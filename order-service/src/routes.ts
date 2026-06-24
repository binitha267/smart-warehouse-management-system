import { Router } from 'express';
import * as orders from './order.service';
import * as auth from './auth.service';

export const router = Router();

router.post('/orders', async (req, res, next) => {
  try {
    const { customerName, items } = req.body;

    res.status(201).json(
      await orders.createOrder(
        customerName,
        items
      )
    );
  } catch (e) {
    next(e);
  }
});

router.get('/orders', async (_req, res, next) => {
  try {
    res.json(
      await orders.listOrders()
    );
  } catch (e) {
    next(e);
  }
});

router.get('/orders/:id', async (req, res, next) => {
  try {
    res.json(
      await orders.getOrderById(
        Number(req.params.id)
      )
    );
  } catch (e) {
    next(e);
  }
});

router.get('/analytics', async (_req, res, next) => {
  try {
    res.json(
      await orders.getOrderAnalytics()
    );
  } catch (e) {
    next(e);
  }
});

router.post('/auth/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;

    res.json(
      await auth.login(
        email,
        password
      )
    );
  } catch (e) {
    next(e);
  }
});

router.post('/auth/register', async (req, res, next) => {
  try {
    const {
      name,
      email,
      password
    } = req.body;

    res.status(201).json(
      await auth.register(
        name,
        email,
        password
      )
    );
  } catch (e) {
    next(e);
  }
});

router.get('/users', async (_req, res, next) => {
  try {
    res.json(
      await auth.getUsers()
    );
  } catch (e) {
    next(e);
  }
});

router.patch(
  '/users/:id/role',
  async (req, res, next) => {
    try {
      const { role } = req.body;

      res.json(
        await auth.updateUserRole(
          Number(req.params.id),
          role
        )
      );
    } catch (e) {
      next(e);
    }
  }
);

router.delete('/users/:id', async (req, res, next) => {
  try {
    res.json(
      await auth.deleteUser(
        Number(req.params.id)
      )
    );
  } catch (e) {
    next(e);
  }
});
