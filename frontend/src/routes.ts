
router.get('/users', async (_req, res, next) => {
  try {
    res.json(await auth.getUsers());
  } catch (e) {
    next(e);
  }
});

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
