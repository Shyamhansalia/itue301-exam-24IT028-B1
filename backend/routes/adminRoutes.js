const router = require('express').Router();
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const { getDashboard } = require('../controllers/adminController');

router.use(authGuard, authorize('admin'));
router.get('/dashboard', getDashboard);

module.exports = router;
