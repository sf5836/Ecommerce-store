const router = require('express').Router();
const auth = require('../middleware/auth');
const isAdmin = require('../middleware/isAdmin');
const {
	subscribe,
	listSubscribers,
	unsubscribe
} = require('../controllers/newsletterController');

router.post('/', subscribe);
router.get('/', auth, isAdmin, listSubscribers);
router.post('/unsubscribe', unsubscribe);

module.exports = router;
