import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProductInTransitComponent } from './product-in-transit.component';

describe('ProductInTransitComponent', () => {
  let component: ProductInTransitComponent;
  let fixture: ComponentFixture<ProductInTransitComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ ProductInTransitComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ProductInTransitComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
