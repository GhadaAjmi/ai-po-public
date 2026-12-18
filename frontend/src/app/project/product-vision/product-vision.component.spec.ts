import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProductVisionComponent } from './product-vision.component';

describe('ProductVisionComponent', () => {
  let component: ProductVisionComponent;
  let fixture: ComponentFixture<ProductVisionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ProductVisionComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(ProductVisionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
