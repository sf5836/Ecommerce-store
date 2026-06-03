const router = require('express').Router();
const {
	getCart,
	addToCart,
	updateCartItem,
	removeFromCart,
	clearCart
} = require('../controllers/cartController');

router.get('/', getCart);
router.post('/add', addToCart);
router.put('/update', updateCartItem);
router.delete('/remove/:itemKey', removeFromCart);
router.delete('/clear', clearCart);

module.exports = router;
