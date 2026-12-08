const router = require('express').Router();
const c = require('../controllers/parcelController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateParcel = require('../middleware/validateParcel');

router.use(authGuard);
router.post('/', authorize('customer'), validateParcel, c.createParcel);
router.get('/my', authorize('customer'), c.getMyParcels); // must stay above other GET routes
router.get('/', authorize('agent'), c.getAllParcels);
router.patch('/:id/cancel', authorize('customer'), c.cancelParcel);
router.patch('/:id/status', authorize('agent'), c.updateStatus);
module.exports = router;
