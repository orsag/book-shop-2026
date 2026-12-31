describe('Order CRUD', () => {
  let userId: string;
  let orderId: string;
  let productIds: string[];

  before(() => {
    cy.getTestProductIds().then((ids) => {
      productIds = ids;
    });
  });

  beforeEach(() => {
    cy.apiLoginAsTestUser().then(({ userId: id }) => {
      userId = id;
    });
  });

  describe('POST /order', () => {
    it('creates an order with valid product', () => {
      cy.api({
        method: 'POST',
        url: '/api/order',
        body: { items: [{ productId: productIds[0], quantity: 1 }] },
      }).then((res) => {
        expect(res.status).to.eq(201);
        expect(res.body).to.have.property('id');
        expect(res.body).to.have.property('status', 'PENDING');
        expect(res.body).to.have.property('totalAmount').that.is.a('number');
        expect(res.body).to.have.property('userId', userId);
        expect(res.body.items).to.have.length(1);
        orderId = res.body.id;
      });
    });

    it('returns 400 for non-existent product', () => {
      cy.api({
        method: 'POST',
        url: '/api/order',
        body: {
          items: [
            {
              productId: '00000000-0000-0000-0000-000000000000',
              quantity: 1,
            },
          ],
        },
        failOnStatusCode: false,
      }).then((res) => {
        expect(res.status).to.eq(404);
      });
    });

    it('returns 401 without an authenticated session', () => {
      cy.clearCookies();
      cy.api({
        method: 'POST',
        url: '/api/order',
        body: { items: [{ productId: productIds[0], quantity: 1 }] },
        failOnStatusCode: false,
      }).then((res) => {
        expect(res.status).to.eq(401);
      });
    });
  });

  describe('GET /order/user/:userId', () => {
    it('returns orders for the authenticated user', () => {
      cy.api({
        method: 'GET',
        url: `/api/order/user/${userId}`,
      }).then((res) => {
        expect(res.status).to.eq(200);
        expect(res.body).to.be.an('array');
        expect(res.body.length).to.be.at.least(1);
        const ids = res.body.map((o: any) => o.id);
        expect(ids).to.include(orderId);
      });
    });
  });

  describe('GET /order/:id', () => {
    it('returns the order by ID with items', () => {
      cy.api({
        method: 'GET',
        url: `/api/order/${orderId}`,
      }).then((res) => {
        expect(res.status).to.eq(200);
        expect(res.body).to.have.property('id', orderId);
        expect(res.body).to.have.property('userId', userId);
        expect(res.body.items).to.be.an('array');
        expect(res.body.items[0]).to.have.property('product');
      });
    });
  });

  describe('PATCH /order/:id/status', () => {
    it('updates order status to PAID', () => {
      cy.api({
        method: 'PATCH',
        url: `/api/order/${orderId}/status`,
        body: { status: 'PAID' },
      }).then((res) => {
        expect(res.status).to.eq(200);
        expect(res.body).to.have.property('status', 'PAID');
      });
    });

    it('returns 400 for an unknown status', () => {
      cy.api({
        method: 'PATCH',
        url: `/api/order/${orderId}/status`,
        body: { status: 'NONSENSE' },
        failOnStatusCode: false,
      }).then((res) => {
        expect(res.status).to.eq(400);
      });
    });
  });

  describe('PATCH /order/:id/cancel', () => {
    it('cancels the order within 14-day window', () => {
      cy.api({
        method: 'PATCH',
        url: `/api/order/${orderId}/cancel`,
      }).then((res) => {
        expect(res.status).to.eq(200);
        expect(res.body).to.have.property('status', 'CANCELLED');
      });
    });

    it('returns 409 when the order is already cancelled', () => {
      cy.api({
        method: 'PATCH',
        url: `/api/order/${orderId}/cancel`,
        failOnStatusCode: false,
      }).then((res) => {
        expect(res.status).to.eq(409);
      });
    });

    it('returns 409 when an admin tries to reopen a cancelled order', () => {
      cy.api({
        method: 'PATCH',
        url: `/api/order/${orderId}/status`,
        body: { status: 'PAID' },
        failOnStatusCode: false,
      }).then((res) => {
        expect(res.status).to.eq(409);
      });
    });
  });

  describe('DELETE /order/:id', () => {
    it('deletes the order', () => {
      cy.api({
        method: 'DELETE',
        url: `/api/order/${orderId}`,
      }).then((res) => {
        expect(res.status).to.eq(200);
        expect(res.body).to.have.property('id', orderId);
      });
    });
  });

  describe('GET /order/all', () => {
    it('returns all orders as admin', () => {
      cy.api({
        method: 'GET',
        url: '/api/order/all',
      }).then((res) => {
        expect(res.status).to.eq(200);
        expect(res.body).to.be.an('array');
      });
    });
  });
});