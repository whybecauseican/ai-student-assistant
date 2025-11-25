export const requireAdmin = (req, res, next) => {
  if (req.isAdmin || req.user?.isAdmin) {
    return next();
  }
  return res.status(403).json({ message: 'Admin privileges required' });
};

