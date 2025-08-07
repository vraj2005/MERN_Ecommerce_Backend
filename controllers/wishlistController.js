import Wishlist from '../models/wishlistModel.js';

const wishlistController = {
  // Add item to wishlist
  addToWishlist: async (req, res) => {
    try {
      const { userId, productId } = req.body;
      
      const wishlistItem = new Wishlist({
        userId,
        productId
      });

      const savedItem = await wishlistItem.save();
      
      res.status(201).json({
        success: true,
        message: 'Item added to wishlist',
        data: savedItem
      });
    } catch (error) {
      if (error.code === 11000) { // Duplicate entry error
        return res.status(400).json({
          success: false,
          message: 'Item already exists in wishlist'
        });
      }
      res.status(500).json({
        success: false,
        message: 'Error adding item to wishlist',
        error: error.message
      });
    }
  },

  // Get user's wishlist
  getWishlist: async (req, res) => {
    try {
      const { userId } = req.params;
      
      const wishlist = await Wishlist.find({ userId })
        .populate('productId')
        .sort({ addedAt: -1 });

      res.status(200).json({
        success: true,
        data: wishlist
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error fetching wishlist',
        error: error.message
      });
    }
  },

  // Remove item from wishlist
  removeFromWishlist: async (req, res) => {
    try {
      const { wishlistId } = req.params;
      
      const deletedItem = await Wishlist.findByIdAndDelete(wishlistId);
      
      if (!deletedItem) {
        return res.status(404).json({
          success: false,
          message: 'Wishlist item not found'
        });
      }

      res.status(200).json({
        success: true,
        message: 'Item removed from wishlist'
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error removing item from wishlist',
        error: error.message
      });
    }
  }
};

export default wishlistController;