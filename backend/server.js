const express = require('express');
const http = require('http');
const cors = require('cors');
require('dotenv').config();

// Modules
const socketModule = require('./shared/socket');
require('./config/db');

// Routes
const authRoutes = require('./modules/auth/routes/auth.routes');
const productRoutes = require('./modules/products/routes/products.routes');
const categoryRoutes = require('./modules/categories/routes/categories.routes');
const brandRoutes = require('./modules/brands/routes/brands.routes');
const bannerRoutes = require('./modules/banners/routes/banners.routes');
const cartRoutes = require('./modules/cart/routes/cart.routes');
const orderRoutes = require('./modules/orders/routes/orders.routes');
const historyRoutes = require('./modules/history/routes/history.routes');
const homeRoutes = require('./modules/home/routes/home.routes');
const dashboardRoutes = require('./modules/dashboard/routes/dashboard.routes');
const userRoutes = require('./modules/users/routes/user.routes');
const blogRoutes = require('./modules/blogs/routes/blogs.routes');
const paymentRoutes = require('./modules/payments/routes/payments.routes');

const app = express();
const server = http.createServer(app);

// Initialize Socket.io
socketModule.init(server);

// CORS — allow only the configured frontend origin
const allowedOrigin = process.env.FRONTEND_URL || 'http://localhost:5173';
app.use(cors({
    origin: allowedOrigin,
    credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/home', homeRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/brands', brandRoutes);
app.use('/api/banners', bannerRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/history', historyRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/users', userRoutes);
app.use('/api/blogs', blogRoutes);
app.use('/api/payments', paymentRoutes);

// Health Check
app.get('/', (req, res) => {
    res.send('SkinMart Backend is running.');
});

// Server Start
const PORT = process.env.PORT || 10000;

server.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`   Accepting requests from: ${allowedOrigin}`);
});

server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
        console.error(`❌ Port ${PORT} already in use`);
        process.exit(1);
    }
    console.error('❌ Server error:', error);
});
