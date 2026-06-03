const express    = require('express');
const dotenv     = require('dotenv');
const cors       = require('cors');
const helmet     = require('helmet');
const morgan     = require('morgan');
const connectDB  = require('./config/db');
const path       = require('path');

dotenv.config();
connectDB();

const app = express();

app.use(helmet());
app.use(morgan('dev'));
app.use(express.static(path.join(__dirname, '../frontend')));

// Configure CORS. During development allow local frontend origins and null (file://).
const allowedOrigins = [process.env.FRONTEND_URL, 'http://localhost:5500', 'http://127.0.0.1:5500'].filter(Boolean);
app.use(cors({
	origin: function (origin, callback) {
		// Allow requests with no origin (curl, server-to-server) and null origin (file://)
		if (!origin || origin === 'null') return callback(null, true);
		// Allow if in allowedOrigins
		if (allowedOrigins.indexOf(origin) !== -1) return callback(null, true);
		// Otherwise reject
		return callback(new Error('Not allowed by CORS'));
	},
	credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/cart', require('./routes/cart'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/reviews', require('./routes/reviews'));
app.use('/api/newsletter', require('./routes/newsletter'));

app.get('/api', (req, res) => res.json({ message: 'TechNova API running' }));

// Global error handler
app.use(require('./middleware/errorHandler'));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log('Server running on port ' + PORT));
