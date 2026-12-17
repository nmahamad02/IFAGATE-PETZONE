import { ComponentFixture, TestBed } from '@angular/core/testing';

import { WholesaleCostReportComponent } from './wholesale-cost-report.component';

describe('WholesaleCostReportComponent', () => {
  let component: WholesaleCostReportComponent;
  let fixture: ComponentFixture<WholesaleCostReportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ WholesaleCostReportComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(WholesaleCostReportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
