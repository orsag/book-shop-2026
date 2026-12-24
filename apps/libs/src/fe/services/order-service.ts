import { inject, Injectable } from '@angular/core';
import { OrderStatus } from '@store/shared-models';
import { Observable } from 'rxjs';
import { ProductDto as IProduct, CreateOrderDto } from '@api';
import { HttpClient } from '@angular/common/http';
import { withLoadingKey } from '../core/loading.interceptor';

export interface CreatedOrderItem {
  productId: string;
  quantity: number;
  price: number;
  product: IProduct;
}

export interface CreatedOrder {
  id: string;
  userId: string;
  totalAmount: number;
  status: OrderStatus;
  createdAt: Date;
  items: CreatedOrderItem[];
}

@Injectable({
  providedIn: 'root',
})
export class OrderService {
  private readonly http = inject(HttpClient);
  private readonly API_URL = '/api/order';

  createOrder(orderData: CreateOrderDto): Observable<CreatedOrder> {
    return this.http.post<CreatedOrder>(this.API_URL, orderData);
  }

  getOrderById(orderId: string): Observable<CreatedOrder> {
    return this.http.get<CreatedOrder>(`${this.API_URL}/${orderId}`);
  }

  getUserOrders(userId: string): Observable<CreatedOrder[]> {
    return this.http.get<CreatedOrder[]>(`${this.API_URL}/user/${userId}`, {
      context: withLoadingKey('orders'),
    });
  }

  cancelOrder(orderId: string): Observable<CreatedOrder> {
    return this.http.patch<CreatedOrder>(
      `${this.API_URL}/${orderId}/cancel`,
      {},
    );
  }

  /**
   * Administration: Fetch all orders from all users
   */
  getAllGlobalOrders(): Observable<CreatedOrder[]> {
    return this.http.get<CreatedOrder[]>(`${this.API_URL}/all`);
  }

  /**
   * Administration: Update the status of any order (PAID, SHIPPED, etc.)
   */
  updateStatus(orderId: string, status: string): Observable<CreatedOrder> {
    return this.http.patch<CreatedOrder>(`${this.API_URL}/${orderId}/status`, {
      status,
    });
  }

  /**
   * Administration: Completely remove an order from the system.
   * The backend deletes the items first and returns the bare order row.
   */
  deleteOrder(orderId: string): Observable<Omit<CreatedOrder, 'items'>> {
    return this.http.delete<Omit<CreatedOrder, 'items'>>(
      `${this.API_URL}/${orderId}`,
    );
  }
}
