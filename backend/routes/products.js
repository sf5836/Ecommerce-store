const router = require('express').Router();
const auth   = require('../middleware/auth');
const isAdmin = require('../middleware/isAdmin');
const {
	getProducts, getFeatured, getDeal,
	getProduct, createProduct, updateProduct, deleteProduct
} = require('../controllers/productController');

router.get('/',          getProducts);
router.get('/featured',  getFeatured);
router.get('/deal',      getDeal);
router.get('/:id',       getProduct);

// Admin-protected routes
router.post('/',         auth, isAdmin, createProduct);
router.put('/:id',       auth, isAdmin, updateProduct);
router.delete('/:id',    auth, isAdmin, deleteProduct);

module.exports = router;
