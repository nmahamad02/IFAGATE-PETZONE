import { Component } from '@angular/core';
import { ReportsService } from 'src/app/services/reports/reports.service';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';

interface WcrLine {
  invoice: string; so: string; productid: string; productName?: string;
  customerId: string; customer: string; channel: string; brand: string; supplier: string;
  qty: number; srp: number; gross: number; discount: number; net: number;
  unitCost: number; cost: number; margin: number; marginPct: number | null;
  sapCost: number | null;
  goodsIssueDate: string | null; invoiceDate: string | null; month: string; glDocs: string;
}

interface WcrGroup {
  invoice: string; invoiceDate: string | null; month: string; channel: string;
  customerId: string; customer: string; rows: WcrLine[];
  qty: number; gross: number; discount: number; net: number; cost: number;
  margin: number; marginPct: number | null; sapCost: number;
}

@Component({
  selector: 'app-wholesale-cost-report',
  templateUrl: './wholesale-cost-report.component.html',
  styleUrls: ['./wholesale-cost-report.component.scss']
})
export class WholesaleCostReportComponent {

  yearList: number[] = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);
  selectedYear = new Date().getFullYear();
  selectedMonth = new Date().getMonth() + 1;
  monthList = [
    { value: 1, name: 'January' }, { value: 2, name: 'February' }, { value: 3, name: 'March' },
    { value: 4, name: 'April' }, { value: 5, name: 'May' }, { value: 6, name: 'June' },
    { value: 7, name: 'July' }, { value: 8, name: 'August' }, { value: 9, name: 'September' },
    { value: 10, name: 'October' }, { value: 11, name: 'November' }, { value: 12, name: 'December' }
  ];
  private monthShort = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  getData = false;
  loaded = false;
  searchText = '';
  onlyIssues = false;          // only invoices where GL and SAP disagree, or revenue with no cost

  allLines: WcrLine[] = [];
  groups: WcrGroup[] = [];
  glOnly: any[] = [];
  sapError = '';
  priceError = '';

  totals = { invoices: 0, lines: 0, qty: 0, gross: 0, discount: 0, net: 0, cost: 0,
             sapCost: 0, margin: 0, marginPct: 0 };

  // Reconciliation to the GL Transaction Listing (from the API footer)
  recon = { linesCost: 0, uninvoiced: 0, tranCost: 0, glOnly: 0, glCost: 0, tieDiff: 0,
            sapTotal: 0, sapVsLines: 0, hasSap: false };

  private productNames = new Map<string, string>();

  constructor(private reportService: ReportsService) {
    this.reportService.getProductListPostGres().subscribe((res: any) => {
      (res || []).forEach((p: any) => this.productNames.set(String(p.material_id), p.material_name));
      this.allLines.forEach(l => l.productName = this.productNames.get(String(l.productid)));
    });
  }

  monthLabel(d: string | null): string {
    if (!d) return '';
    const [y, m] = d.split('-');
    return `${this.monthShort[+m - 1]}-${y.substring(2)}`;
  }

  get glOnlyTotal(): number {
    return this.round(this.glOnly.reduce((s, d) => s + d.amount, 0));
  }

  load() {
    this.getData = true;
    this.loaded = false;
    this.reportService.getWholesaleCostReport(this.selectedYear, this.selectedMonth)
      .subscribe((res: any) => {
        const rows = res?.rows || [];
        const f = res?.footer || {};

        this.allLines = rows.map((r: any) => {
          const qty = -(+r.qty);                       // sales are stored as negative quantities
          const absQty = Math.abs(qty);
          const net = +r.revenue;
          const cost = +(r.gl_cost || 0);
          const grossRaw = (r.gross === null || r.gross === undefined) ? null : +r.gross;
          const gross = grossRaw === null ? net : grossRaw;   // no list price in SAP: SRP = net price
          const invoiceDate = r.invoiceDate ? String(r.invoiceDate).substring(0, 10) : null;
          return {
            invoice: String(r.invoice), so: String(r.so), productid: String(r.productid),
            productName: this.productNames.get(String(r.productid)),
            customerId: r.customerid || '', customer: r.customer || '',
            channel: (r.sales_channel || '').trim(), brand: r.brand || '', supplier: r.supplier || '',            
            qty,
            srp: absQty ? Math.abs(gross) / absQty : 0,
            gross, discount: gross - net, net,
            unitCost: absQty ? Math.abs(cost) / absQty : 0,
            cost, margin: net - cost,
            marginPct: net ? ((net - cost) / net) * 100 : null,
            sapCost: (r.sap_cost === null || r.sap_cost === undefined) ? null : +r.sap_cost,
            goodsIssueDate: r.goods_issue_date ? String(r.goods_issue_date).substring(0, 10) : null,
            invoiceDate, month: this.monthLabel(invoiceDate),
            glDocs: r.gl_docs || ''
          } as WcrLine;
        });

        this.glOnly = (res?.gl_only || []).map((d: any) => ({ ...d, amount: +d.amount, gl_lines: +d.gl_lines }));

        this.sapError = f.sap_error || '';
        this.priceError = f.sap_price_error || '';
        const hasSap = f.sap_cost_total !== undefined && !f.sap_error;
        const linesCost = this.round(this.allLines.reduce((s, l) => s + l.cost, 0));
        const tranCost = +f.tran_cost || 0;
        const glCost = +f.gl_cost || 0;
        const uninvoiced = +f.uninvoiced_cost || 0;
        const sapTotal = hasSap ? +f.sap_cost_total : 0;
        this.recon = {
          linesCost,
          uninvoiced: this.round(uninvoiced),
          tranCost: this.round(tranCost),
          glCost: this.round(glCost),
          glOnly: this.round(glCost - tranCost),
          // lines + uninvoiced should equal the tran total; anything left is cost
          // that was issued in another month
          tieDiff: this.round(tranCost - (linesCost + uninvoiced)),
          sapTotal: this.round(sapTotal),
          sapVsLines: this.round(linesCost - sapTotal),
          hasSap
        };

        this.loaded = true;
        this.getData = false;
        this.applyFilters();
      }, () => {
        this.getData = false;
        alert('Failed to load report');
      });
  }

  applyFilters() {
    const q = this.searchText.trim().toLowerCase();
    const map = new Map<string, WcrGroup>();

    for (const l of this.allLines) {
      const hay = `${l.invoice} ${l.customer} ${l.customerId} ${l.productid} ${l.productName || ''} ${l.brand} ${l.supplier} ${l.channel}`.toLowerCase();
      if (q && !hay.includes(q)) continue;
      let g = map.get(l.invoice);
      if (!g) {
        g = { invoice: l.invoice, invoiceDate: l.invoiceDate, month: l.month, channel: l.channel,
              customerId: l.customerId, customer: l.customer, rows: [],
              qty: 0, gross: 0, discount: 0, net: 0, cost: 0, margin: 0, marginPct: null, sapCost: 0 };
        map.set(l.invoice, g);
      }
      g.rows.push(l);
      g.qty += l.qty;
      g.gross += l.gross;
      g.discount += l.discount;
      g.net += l.net;
      g.cost += l.cost;
      g.sapCost += l.sapCost || 0;
    }

    let groups = [...map.values()].map(g => {
      g.margin = g.net - g.cost;
      g.marginPct = g.net ? (g.margin / g.net) * 100 : null;
      return g;
    });

    if (this.onlyIssues) {
      groups = groups.filter(g =>
        Math.abs(g.cost - g.sapCost) > 0.005 ||
        g.rows.some(r => r.net !== 0 && r.cost === 0));
    }
    this.groups = groups.sort((a, b) => a.invoice.localeCompare(b.invoice, undefined, { numeric: true }));

    const sum = (f: (g: WcrGroup) => number) => this.groups.reduce((s, g) => s + f(g), 0);
    const net = sum(g => g.net), cost = sum(g => g.cost);
    this.totals = {
      invoices: this.groups.length,
      lines: sum(g => g.rows.length),
      qty: sum(g => g.qty),
      gross: sum(g => g.gross),
      discount: sum(g => g.discount),
      net, cost,
      sapCost: sum(g => g.sapCost),
      margin: net - cost,
      marginPct: net ? ((net - cost) / net) * 100 : 0
    };
  }

  // goods issued in a different month than the one being reported
  isOtherMonth(l: WcrLine): boolean {
    if (!l.goodsIssueDate) return false;
    const [y, m] = l.goodsIssueDate.split('-');
    return +y !== this.selectedYear || +m !== this.selectedMonth;
  }

  private round(n: number): number { return Math.round(n * 1000) / 1000; }

  exportExcel() {
    const wb = XLSX.utils.book_new();
    const monthName = this.monthList.find(m => m.value === this.selectedMonth)?.name;

    const detail = [
      ['Invoice', 'Invoice Date', 'Month', 'Sales Channel', 'Customer ID', 'Customer', 'Sales Order',
       'Product ID', 'Product Name', 'Brand', 'Supplier', 'Qty Sold', 'Unit Price (SRP)', 'Gross Sales',
       'Discount', 'Net Sales', 'Unit Cost (GL)', 'Net Cost (GL)', 'Net Margin', 'Net Mar %',
       'SAP Report Cost', 'Difference (GL - SAP)', 'Goods Issue Date', 'GL Document'],
      ...this.groups.flatMap(g => g.rows.map(l => [
        l.invoice, l.invoiceDate || '', l.month, l.channel, l.customerId, l.customer, l.so,
        l.productid, l.productName || '', l.brand, l.supplier, l.qty,
        this.round(l.srp), this.round(l.gross), this.round(l.discount), this.round(l.net),
        this.round(l.unitCost), this.round(l.cost), this.round(l.margin),
        l.marginPct === null ? '' : this.round(l.marginPct),
        l.sapCost === null ? '' : this.round(l.sapCost),
        l.sapCost === null ? '' : this.round(l.cost - l.sapCost),
        l.goodsIssueDate || '', l.glDocs
      ]))
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(detail), 'Invoice x Item');

    const inv = [
      ['Invoice', 'Invoice Date', 'Month', 'Sales Channel', 'Customer ID', 'Customer', 'Lines', 'Qty Sold',
       'Gross Sales', 'Discount', 'Net Sales', 'Net Cost (GL)', 'Net Margin', 'Net Mar %',
       'SAP Report Cost', 'Difference (GL - SAP)'],
      ...this.groups.map(g => [g.invoice, g.invoiceDate || '', g.month, g.channel, g.customerId, g.customer,
        g.rows.length, g.qty, this.round(g.gross), this.round(g.discount), this.round(g.net),
        this.round(g.cost), this.round(g.margin), g.marginPct === null ? '' : this.round(g.marginPct),
        this.round(g.sapCost), this.round(g.cost - g.sapCost)]),
      [], ['Total', '', '', '', '', '', this.totals.lines, this.totals.qty, this.round(this.totals.gross),
        this.round(this.totals.discount), this.round(this.totals.net), this.round(this.totals.cost),
        this.round(this.totals.margin), this.round(this.totals.marginPct),
        this.round(this.totals.sapCost), this.round(this.totals.cost - this.totals.sapCost)]
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(inv), 'Invoice Summary');

    const r = this.recon;
    const rec: any[][] = [['Reconciliation to GL Transaction Listing (GL 40141)', 'KWD']];
    if (r.hasSap) {
      rec.push(['Cost per SAP report (Customer Invoice Volume with Price Components)', r.sapTotal]);
      rec.push(['Posted cost higher / (lower) than SAP report', r.sapVsLines]);
    }
    rec.push(
      ['Cost on invoice lines (this report)', r.linesCost],
      ['Cost issued, not invoiced (incl. returns)', r.uninvoiced],
      ['Issued in another month', r.tieDiff],
      ['Posted cost in transaction tables', r.tranCost],
      ['Entries only in GL Transaction Listing', r.glOnly],
      ['GL Transaction Listing total (GL 40141)', r.glCost]
    );
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rec), 'Reconciliation');

    const glo = [
      ['Date', 'GL Document', 'Journal Entry', 'Reference', 'GL Lines', 'Amount'],
      ...this.glOnly.map(d => [d.doc_date, d.docid, d.journalentry || '', d.journalref || '', d.gl_lines, this.round(d.amount)]),
      [], ['Total', '', '', '', '', this.glOnlyTotal]
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(glo), 'GL Entries Not on Invoices');

    const buffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    FileSaver.saveAs(
      new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      `wholesale-cost-report-${monthName}-${this.selectedYear}.xlsx`);
  }
}