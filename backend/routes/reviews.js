const router = require('express').Router();
const auth = require('../middleware/auth');
const {
	getReviews,
	createReview,
	updateReview,
	deleteReview
} = require('../controllers/reviewController');

router.get('/', getReviews);
router.get('/product/:productId', getReviews);
router.post('/', auth, createReview);
router.put('/:id', auth, updateReview);
router.delete('/:id', auth, deleteReview);

module.exports = router;
