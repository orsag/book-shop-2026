import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Administration } from './administration';
import { getTranslocoModule } from '@core';
import { computed, signal } from '@angular/core';
import { AppStore, UserStore, CartStore } from '@store';
import {
  DEFAULT_MAX_LIMIT,
  DEFAULT_PAGE,
  DEFAULT_SEARCH,
  DEFAULT_TYPE,
} from '@store/libs';
import { vi } from 'vitest';
import { MockComponent } from 'ng-mocks';
import { OrderTable, ProductTableTns } from '@component';
import { provideRouter } from '@angular/router';

describe('Administration', () => {
  let component: Administration;
  let mockAppStore: any;
  let mockUserStore: any;
  let mockCartStore: any;
  let fixture: ComponentFixture<Administration>;
  const productsLoading = signal(false);
  const productsResource = {
    isLoading: productsLoading,
    value: signal([]),
    error: signal(undefined),
    status: signal('idle'),
    hasValue: signal(false),
    reload: vi.fn(() => false),
  };

  beforeEach(async () => {
    mockCartStore = {
      reloadOrders: vi.fn(),
    };
    mockUserStore = {
      isLoggedIn: computed(() => false),
      isAdmin: computed(() => false),
    };
    mockAppStore = {
      productsResource,
      userId: signal({ id: '123456' }),
      isLoading: signal(false),
      isEmpty: signal(true),
      viewLayout: signal('grid'),
      products: signal([]),
      hasMorePage: computed(() => true),
      filters: signal({
        type: DEFAULT_TYPE,
        page: DEFAULT_PAGE,
        limit: DEFAULT_MAX_LIMIT,
        search: DEFAULT_SEARCH,
        category: null,
        sortBy: null,
        isDiscounted: false,
      }),
      totalPages: computed(() => 1),
      isBook: computed(() => true),
      isGame: computed(() => false),
      isGastro: computed(() => false),
      setPage: vi.fn(),
    };

    TestBed.overrideComponent(Administration, {
      remove: { imports: [OrderTable, ProductTableTns] },
      add: {
        imports: [MockComponent(OrderTable), MockComponent(ProductTableTns)],
      },
    });

    await TestBed.configureTestingModule({
      imports: [Administration, getTranslocoModule()],
      providers: [
        provideRouter([]),
        { provide: AppStore, useValue: mockAppStore },
        { provide: UserStore, useValue: mockUserStore },
        { provide: CartStore, useValue: mockCartStore },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Administration);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
