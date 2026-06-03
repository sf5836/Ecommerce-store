const router = require('express').Router();
const auth = require('../middleware/auth');
const isAdmin = require('../middleware/isAdmin');
const {
  getUsers,
  deleteUser,
  getAdminOrders,
  updateAdminOrderStatus
} = require('../controllers/adminController');

router.use(auth, isAdmin);

router.get('/users', getUsers);
router.delete('/users/:id', deleteUser);
router.get('/orders', getAdminOrders);
router.put('/orders/:id/status', updateAdminOrderStatus);

module.exports = router;