import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { getTranslocoModule } from '@core';
import { ProductError } from './product-error';

describe('ProductError', () => {
  let component: ProductError;
  let fixture: ComponentFixture<ProductError>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductError, getTranslocoModule()],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(ProductError);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render a link back to the dashboard', () => {
    const link: HTMLAnchorElement = fixture.nativeElement.querySelector('a');
    expect(link.getAttribute('href')).toBe('/');
  });
});
