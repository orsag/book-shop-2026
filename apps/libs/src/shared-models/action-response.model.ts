/** Body returned by mutation endpoints that have no entity to send back (e.g. DELETE /products/:id). */
export interface ActionResponse {
  success: boolean;
  message: string;
  warning?: boolean;
}
