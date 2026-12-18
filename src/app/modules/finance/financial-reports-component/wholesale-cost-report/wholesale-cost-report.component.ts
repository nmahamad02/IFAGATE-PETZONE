import { Component } from '@angular/core';
import { ReportsService } from 'src/app/services/reports/reports.service';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';

interface WcrLine {
  invoice: string; so: string; productid: string; customer: string;
  qty: number; revenue: number; gl_cost: number; sap_cost: number | null; difference: number;
  goods_issue_date: string | null; invoiceDate: string | null; gl_docs: string;
  productName?: string;
}

interface WcrGroup {
  invoice: string; invoiceDate: string | null; customer: string;
  rows: WcrLine[]; revenue: number; cost: number; sapCost: number; difference: number; margin: number;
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

  getData = false;
  loaded = false;
  searchText = '';
  onlyIssues = false;          // only invoices where GL and SAP disagree, or revenue with no cost

  allLines: WcrLine[] = [];
  groups: WcrGroup[] = [];
  sapError = '';

  totals = { revenue: 0, cost: 0, sapCost: 0, difference: 0, margin: 0, invoices: 0, lines: 0 };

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

  load() {
    this.getData = true;
    this.loaded = false;
    this.reportService.getWholesaleCostReport(this.selectedYear, this.selectedMonth)
      .subscribe((res: any) => {
        const rows = res?.rows || [];
        const f = res?.footer || {};

        this.allLines = rows.map((r: any) => ({
          invoice: String(r.invoice), so: String(r.so), productid: String(r.productid),
          customer: r.customer,
          qty: Math.abs(+r.qty), revenue: +r.revenue, gl_cost: +(r.gl_cost || 0),
          sap_cost: (r.sap_cost === null || r.sap_cost === undefined) ? null : +r.sap_cost,
          difference: +r.revenue - +(r.gl_cost || 0),
          goods_issue_date: r.goods_issue_date ? String(r.goods_issue_date).substring(0, 10) : null,
          invoiceDate: r.invoiceDate ? String(r.invoiceDate).substring(0, 10) : null,
          gl_docs: r.gl_docs || '',
          productName: this.productNames.get(String(r.productid))
        }));

        this.sapError = f.sap_error || '';
        const hasSap = f.sap_cost_total !== undefined && !f.sap_error;
        const linesCost = this.round(this.allLines.reduce((s, l) => s + l.gl_cost, 0));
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
      if (q && !(`${l.invoice} ${l.customer} ${l.productid} ${l.productName || ''}`.toLowerCase().includes(q))) continue;
      let g = map.get(l.invoice);
      if (!g) {
        g = { invoice: l.invoice, invoiceDate: l.invoiceDate, customer: l.customer,
              rows: [], revenue: 0, cost: 0, sapCost: 0, difference: 0, margin: 0 };
        map.set(l.invoice, g);
      }
      g.rows.push(l);
      g.revenue += l.revenue;
      g.cost += l.gl_cost;
      g.sapCost += l.sap_cost || 0;
    }

    let groups = [...map.values()].map(g => {
      g.difference = g.revenue - g.cost;
      g.margin = g.revenue === 0 ? 0 : (g.difference / g.revenue) * 100;
      return g;
    });

    if (this.onlyIssues) {
      groups = groups.filter(g =>
        Math.abs(g.cost - g.sapCost) > 0.005 ||
        g.rows.some(r => r.revenue !== 0 && r.gl_cost === 0));
    }
    this.groups = groups.sort((a, b) => a.invoice.localeCompare(b.invoice, undefined, { numeric: true }));

    const revenue = this.groups.reduce((s, g) => s + g.revenue, 0);
    const cost = this.groups.reduce((s, g) => s + g.cost, 0);
    this.totals = {
      revenue, cost,
      sapCost: this.groups.reduce((s, g) => s + g.sapCost, 0),
      difference: revenue - cost,
      margin: revenue === 0 ? 0 : ((revenue - cost) / revenue) * 100,
      invoices: this.groups.length,
      lines: this.groups.reduce((s, g) => s + g.rows.length, 0)
    };
  }

  // goods issued in a different month than the one being reported
  isOtherMonth(l: WcrLine): boolean {
    if (!l.goods_issue_date) return false;
    const [y, m] = l.goods_issue_date.split('-');
    return +y !== this.selectedYear || +m !== this.selectedMonth;
  }

  private round(n: number): number { return Math.round(n * 1000) / 1000; }

  exportExcel() {
    const wb = XLSX.utils.book_new();
    const monthName = this.monthList.find(m => m.value === this.selectedMonth)?.name;

    const detail = [
      ['Invoice', 'Invoice Date', 'Customer', 'Sales Order', 'Product ID', 'Product Name', 'Qty',
       'Revenue', 'SAP Report Cost', 'GL Cost', 'Difference (GL - SAP)', 'Margin % (GL)',
       'Goods Issue Date', 'GL Document'],
      ...this.groups.flatMap(g => g.rows.map(l => [
        l.invoice, l.invoiceDate || '', l.customer, l.so, l.productid, l.productName || '', l.qty,
        this.round(l.revenue),
        l.sap_cost === null ? '' : this.round(l.sap_cost),
        this.round(l.gl_cost),
        l.sap_cost === null ? '' : this.round(l.gl_cost - l.sap_cost),
        l.revenue === 0 ? '' : this.round((l.difference / l.revenue) * 100),
        l.goods_issue_date || '', l.gl_docs
      ]))
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(detail), 'Invoice x Item');

    const inv = [
      ['Invoice', 'Invoice Date', 'Customer', 'Lines', 'Revenue', 'SAP Report Cost', 'GL Cost',
       'Difference (GL - SAP)', 'Margin % (GL)'],
      ...this.groups.map(g => [g.invoice, g.invoiceDate || '', g.customer, g.rows.length,
        this.round(g.revenue), this.round(g.sapCost), this.round(g.cost),
        this.round(g.cost - g.sapCost), this.round(g.margin)]),
      [], ['Total', '', '', this.totals.lines, this.round(this.totals.revenue), this.round(this.totals.sapCost),
        this.round(this.totals.cost), this.round(this.totals.cost - this.totals.sapCost), this.round(this.totals.margin)]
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

    const buffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    FileSaver.saveAs(
      new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      `wholesale-cost-report-${monthName}-${this.selectedYear}.xlsx`);
  }
}