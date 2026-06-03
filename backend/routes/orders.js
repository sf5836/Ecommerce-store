const router = require('express').Router();
const auth = require('../middleware/auth');
const isAdmin = require('../middleware/isAdmin');
const {
	getOrders,
	getOrderById,
	createOrder,
	updateOrderStatus
} = require('../controllers/orderController');

router.get('/', auth, getOrders);
router.get('/:id', auth, getOrderById);
router.post('/', auth, createOrder);
router.put('/:id/status', auth, isAdmin, updateOrderStatus);

module.exports = router;
