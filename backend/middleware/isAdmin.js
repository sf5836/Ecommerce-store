const User = require('../models/User');

module.exports = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ message: 'Not authenticated' });
    const user = await User.findById(userId);
    if (!user || user.role !== 'admin')
      return res.status(403).json({ message: 'Admin access required' });
    next();
  } catch (err) {
    next(err);
  }
};
