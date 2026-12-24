import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Detail } from './detail';
import { getTranslocoModule } from '@core';
import { vi } from 'vitest';
import { of, throwError } from 'rxjs';
import { BookService, UXService } from '@service';
import { CartStore } from '@store';
import { MOCKED_PRODUCT } from '@store/libs';

describe('Detail', () => {
  let component: Detail;
  let fixture: ComponentFixture<Detail>;
  let mockUXService: any;
  let mockCartStore: any;
  let mockBookService: any;

  beforeEach(async () => {
    mockUXService = {
      author: vi.fn().mockReturnValue('The Prophet'),
      category: vi.fn().mockReturnValue('Fiction'),
      readingHours: vi.fn().mockReturnValue(10),
      isInCart: vi.fn().mockReturnValue(false),
    };

    mockCartStore = {
      addToCart: vi.fn(),
      removeItem: vi.fn(),
    };

    mockBookService = {
      getOne: vi.fn().mockReturnValue(of(MOCKED_PRODUCT)),
    };

    await TestBed.configureTestingModule({
      imports: [Detail, getTranslocoModule()],
      providers: [
        { provide: CartStore, useValue: mockCartStore },
        { provide: UXService, useValue: mockUXService },
        { provide: BookService, useValue: mockBookService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Detail);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('id', '123');
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('loads the product for the route id', () => {
    expect(mockBookService.getOne).toHaveBeenCalledWith(
      '123',
      expect.anything(),
    );
    expect(component.book()).toEqual(MOCKED_PRODUCT);
  });

  it('should rethrow fetch errors so the router error boundary can handle them', () => {
    const error = new Error('Not found');
    mockBookService.getOne.mockReturnValue(throwError(() => error));
    fixture.componentRef.setInput('id', 'missing');
    // toObservable emits from an effect; flushing it re-renders the template,
    // which reads book() and rethrows, exactly what the error boundary relies on.
    expect(() => TestBed.tick()).toThrow(error);

    expect(() => component.book()).toThrow(error);
  });
});
