import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { OrderService } from '@service';
import { Success } from './success';

const MOCK_CREATED_ORDER = {
  id: 'd93bckja0a',
  userId: 'd93bckja0a',
  totalAmount: 1,
  status: 'PENDING',
  createdAt: new Date(),
  items: [],
};

describe('Success', () => {
  let component: Success;
  let fixture: ComponentFixture<Success>;
  let getOrderById: ReturnType<typeof vi.fn>;

  async function setup(id: string) {
    fixture.componentRef.setInput('id', id);
    await fixture.whenStable();
  }

  beforeEach(async () => {
    getOrderById = vi.fn().mockReturnValue(of(MOCK_CREATED_ORDER));

    await TestBed.configureTestingModule({
      imports: [Success],
      providers: [
        provideRouter([]),
        { provide: OrderService, useValue: { getOrderById } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Success);
    component = fixture.componentInstance;
  });

  it('should create', async () => {
    await setup('d93bckja0a');
    expect(component).toBeTruthy();
  });

  it('loads the order for the route id', async () => {
    await setup('d93bckja0a');

    expect(getOrderById).toHaveBeenCalledWith('d93bckja0a');
    expect(component.order()).toEqual(MOCK_CREATED_ORDER);
    expect(component.isLoading()).toBe(false);
  });

  it('re-fetches when the id changes', async () => {
    await setup('d93bckja0a');
    await setup('other-id');

    expect(getOrderById).toHaveBeenCalledTimes(2);
    expect(getOrderById).toHaveBeenLastCalledWith('other-id');
  });

  it('shows the not-found state when loading fails', async () => {
    getOrderById.mockReturnValue(throwError(() => new Error('404')));
    await setup('missing-id');
    fixture.detectChanges();

    expect(component.order()).toBeNull();
    expect(component.isLoading()).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('#missing-id');
  });

  it('does not fetch when the id is empty', async () => {
    await setup('');

    expect(getOrderById).not.toHaveBeenCalled();
    expect(component.order()).toBeNull();
  });
});
