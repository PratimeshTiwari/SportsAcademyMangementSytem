import express from 'express';
import dotenv from 'dotenv';
import academyRoutes from './routes/academy.routes.js';
import sportRoutes from './routes/sport.routes.js';
import academySportRoutes from './routes/academySport.routes.js';  // Add this

dotenv.config();

const app = express();
const PORT = process.env.PORT || 8080;

// Middleware
app.use(express.json());

// Test route
app.get('/', (req, res) => {
    res.json({ 
        message: 'Server is running!',
        endpoints: {
            academies: '/api/academies',
            sports: '/api/sports',
            'academy-sports': '/api/academy-sports'  
        }
    });
});

// Routes
app.use('/api/academies', academyRoutes);
app.use('/api/sports', sportRoutes);
app.use('/api/academy-sports', academySportRoutes);

// Start server
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});