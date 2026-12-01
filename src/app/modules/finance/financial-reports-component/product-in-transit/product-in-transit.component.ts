import { Component } from '@angular/core';
import { ReportsService } from 'src/app/services/reports/reports.service';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';

interface PoRow {
  po_number: string; supplier_id: string; supplier_name: string; category: string;
  order_date: string; order_month: string; due_date: string | null;
  lines: number; open_lines: number; issued_kwd: number; open_kwd: number;
  first_receipt: string | null; last_receipt: string | null; days_open: number;
}

@Component({
  selector: 'app-product-in-transit',
  templateUrl: './product-in-transit.component.html',
  styleUrls: ['./product-in-transit.component.scss']
})
export class ProductInTransitComponent {

  yearList: number[] = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);
  selectedYear = new Date().getFullYear();
  selectedCategory = 'Foreign';
  selectedSupplier = 'ALL';
  selectedStatus = 'ALL';                    // ALL | OPEN | RECEIVED
  matrixBasis: 'order' | 'planned' = 'order';
  activeTab: 'month' | 'matrix' | 'open' = 'month';

  getData = false;
  loaded = false;
  today = new Date().toISOString().substring(0, 10);

  allRows: PoRow[] = [];
  filteredRows: PoRow[] = [];
  supplierList: { id: string; name: string }[] = [];

  kpis = {
    posIssued: 0, issuedKwd: 0, receivedKwd: 0, posOpen: 0, openKwd: 0,
    notReceivedPos: 0, notReceivedKwd: 0, shortPos: 0, shortKwd: 0,
    overdueCount: 0, overdueKwd: 0, oldestOpenDays: 0
  };
  byMonth: any[] = [];
  matrixCols: string[] = [];
  matrix: any[] = [];
  openOrders: PoRow[] = [];

  private monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  constructor(private reportService: ReportsService) {}


  load() {
    this.getData = true;
    this.reportService.getProductInTransit(this.selectedYear, this.selectedCategory)
      .subscribe((res: any) => {
        this.allRows = (res || []).map((r: any) => ({
          ...r,
          lines: +r.lines, open_lines: +r.open_lines,
          issued_kwd: +r.issued_kwd, open_kwd: +r.open_kwd, days_open: +r.days_open
        }));
        const sup = new Map<string, string>();
        this.allRows.forEach(r => sup.set(r.supplier_id, r.supplier_name));
        this.supplierList = [...sup.entries()]
          .map(([id, name]) => ({ id, name }))
          .sort((a, b) => a.name.localeCompare(b.name));
        this.selectedSupplier = 'ALL';
        this.loaded = true;
        this.getData = false;
        this.applyFilters();
      }, () => {
        this.getData = false;
        alert('Failed to load report');
      });
  }

  isOpen(r: PoRow) { return r.open_lines > 0; }
openStatus(r: PoRow) { return (r.open_lines === r.lines && !r.last_receipt) ? 'Not received' : 'Short-shipped'; }  isOverdue(r: PoRow) { return this.isOpen(r) && !!r.due_date && r.due_date < this.today; }
  daysOverdue(r: PoRow): number | string {
    if (!r.due_date) return '—';
    const d = Math.floor((Date.now() - new Date(r.due_date).getTime()) / 86400000);
    return d > 0 ? d : 0;
  }

  applyFilters() {
    let rows = this.allRows;
    if (this.selectedSupplier !== 'ALL') rows = rows.filter(r => r.supplier_id === this.selectedSupplier);
    if (this.selectedStatus === 'OPEN') rows = rows.filter(r => this.isOpen(r));
    if (this.selectedStatus === 'RECEIVED') rows = rows.filter(r => !this.isOpen(r));
    this.filteredRows = rows;

    // ---- by order month
    const m = new Map<string, any>();
    for (const r of rows) {
      const x = m.get(r.order_month) ||
        { order_month: r.order_month, posIssued: 0, issuedKwd: 0, posOpen: 0, openKwd: 0 };
      x.posIssued++;
      x.issuedKwd += r.issued_kwd;
      if (this.isOpen(r)) { x.posOpen++; x.openKwd += r.open_kwd; }
      m.set(r.order_month, x);
    }
    this.byMonth = [...m.values()]
      .sort((a, b) => a.order_month.localeCompare(b.order_month))
      .map(x => ({ ...x, posReceived: x.posIssued - x.posOpen, receivedKwd: x.issuedKwd - x.openKwd }));

    // ---- KPIs
    const open = rows.filter(r => this.isOpen(r));
    const notRec = open.filter(r => !r.last_receipt);
    const short = open.filter(r => !!r.last_receipt);
    const overdue = open.filter(r => this.isOverdue(r));
    const sum = (a: PoRow[], f: (r: PoRow) => number) => a.reduce((s, r) => s + f(r), 0);
    this.kpis = {
      posIssued: this.byMonth.reduce((s, x) => s + x.posIssued, 0),
      issuedKwd: this.byMonth.reduce((s, x) => s + x.issuedKwd, 0),
      receivedKwd: this.byMonth.reduce((s, x) => s + x.receivedKwd, 0),
      posOpen: open.length, openKwd: sum(open, r => r.open_kwd),
      notReceivedPos: notRec.length, notReceivedKwd: sum(notRec, r => r.open_kwd),
      shortPos: short.length, shortKwd: sum(short, r => r.open_kwd),
      overdueCount: overdue.length, overdueKwd: sum(overdue, r => r.open_kwd),
      oldestOpenDays: open.length ? Math.max(...open.map(r => r.days_open)) : 0
    };

    // ---- row month x month the PO's last receipt came in
    const colSet = new Set<string>();
    const mm = new Map<string, any>();
    for (const r of rows) {
      const rowKey = (this.matrixBasis === 'planned' && r.due_date) ? r.due_date.substring(0, 7) : r.order_month;
      const col = this.isOpen(r) ? 'OPEN' : (r.last_receipt ? r.last_receipt.substring(0, 7) : 'NONE');
      colSet.add(col);
      const row = mm.get(rowKey) || { order_month: rowKey, cells: {}, totalPos: 0, totalKwd: 0, owing: 0 };
      const c = row.cells[col] || { pos: 0, kwd: 0, open: 0 };
      c.pos++;
      c.kwd += r.issued_kwd;
      if (this.isOpen(r)) {
        c.open += r.open_kwd;
        row.owing += r.open_kwd;
      }
      row.cells[col] = c;
      row.totalPos++;
      row.totalKwd += r.issued_kwd;
      mm.set(rowKey, row);
    }
    this.matrixCols = [...colSet].filter(c => c !== 'OPEN' && c !== 'NONE').sort()
      .concat(colSet.has('NONE') ? ['NONE'] : [], colSet.has('OPEN') ? ['OPEN'] : []);
    this.matrix = [...mm.values()].sort((a, b) => a.order_month.localeCompare(b.order_month));

    // ---- open list, oldest first
    this.openOrders = [...open].sort((a, b) => b.days_open - a.days_open);
  }

  monthLabel(ym: string): string {
    const [y, mo] = ym.split('-');
    return `${this.monthNames[+mo - 1]} ${y.substring(2)}`;
  }
  colLabel(c: string): string {
    if (c === 'OPEN') return 'Still open';
    if (c === 'NONE') return 'Closed, no receipt';
    return this.monthLabel(c);
  }
  private r3(n: number): number { return Math.round(n * 1000) / 1000; }

  exportExcel() {
    const wb = XLSX.utils.book_new();

    const s1 = [['Order Month','POs Issued','Issued KWD','POs Received','Received KWD','POs Open','Open KWD'],
      ...this.byMonth.map(x => [x.order_month, x.posIssued, this.r3(x.issuedKwd),
        x.posReceived, this.r3(x.receivedKwd), x.posOpen, this.r3(x.openKwd)])];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(s1), 'By Order Month');

    const head = [this.matrixBasis === 'planned' ? 'Planned Month' : 'Order Month',
      ...this.matrixCols.map(c => this.colLabel(c)), 'Total'];
    const kwdRows = this.matrix.map(r => [r.order_month,
      ...this.matrixCols.map(c => this.r3(r.cells[c]?.kwd || 0)),
      this.r3(r.totalKwd), this.r3(r.owing)]);
    const posRows = this.matrix.map(r => [r.order_month,
      ...this.matrixCols.map(c => r.cells[c]?.pos || 0), r.totalPos]);
    XLSX.utils.book_append_sheet(wb,
      XLSX.utils.aoa_to_sheet([[...head, 'Still open - owing KWD'], ...kwdRows]), 'Delivery Matrix KWD');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([head, ...posRows]), 'Delivery Matrix POs');

    const openSheet = [['PO','Supplier','Order Date','Due Date','Last Receipt','Status','Open Lines','Lines',
      'Issued KWD','Open KWD','Days Open','Days Overdue'],
      ...this.openOrders.map(r => [r.po_number, r.supplier_name, r.order_date, r.due_date || '',
        r.last_receipt || '', this.openStatus(r), r.open_lines, r.lines,
        this.r3(r.issued_kwd), this.r3(r.open_kwd), r.days_open, this.daysOverdue(r)])];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(openSheet), 'Open Orders');

    const detail = [['PO','Supplier ID','Supplier','Category','Order Date','Due Date','First Receipt','Last Receipt',
      'Lines','Open Lines','Issued KWD','Open KWD'],
      ...this.filteredRows.map(r => [r.po_number, r.supplier_id, r.supplier_name, r.category, r.order_date,
        r.due_date || '', r.first_receipt || '', r.last_receipt || '', r.lines, r.open_lines,
        this.r3(r.issued_kwd), this.r3(r.open_kwd)])];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(detail), 'PO Detail');

    const buffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    FileSaver.saveAs(
      new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      `product-in-transit-${this.selectedYear}-${this.selectedCategory}.xlsx`);
  }
}