# Rapid Rescue Platform

A comprehensive emergency response and professional services platform connecting help seekers with verified volunteers and professionals.

## Features

- User Authentication (Email/Phone)
- Multiple User Roles (Volunteer, Help Seeker, Professional)
- Real-time Emergency Response System
- Professional Services Marketplace
- Location-based Service Matching
- Real-time Tracking
- Document Verification for Professionals
- Payment Integration for Professional Services
- Rating and Review System

## Tech Stack

- Backend: Node.js, Express.js, MongoDB
- Frontend: React.js, Material-UI
- Real-time: Socket.IO
- Maps: Leaflet
- Payment: Stripe
- File Storage: Cloudinary

## Setup Instructions

### Backend Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create a `.env` file with the following variables:
   ```
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/rapid-rescue
   JWT_SECRET=your_jwt_secret
   CLOUDINARY_CLOUD_NAME=your_cloud_name
   CLOUDINARY_API_KEY=your_api_key
   CLOUDINARY_API_SECRET=your_api_secret
   STRIPE_SECRET_KEY=your_stripe_secret_key
   ```

3. Start the server:
   ```bash
   npm start
   ```

### Frontend Setup

1. Navigate to frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm start
   ```

## User Roles

### Help Seeker
- Emergency Services Request
- Professional Services Booking
- Real-time Tracking
- Rating System

### Volunteer
- Emergency Response
- Location-based Matching
- Real-time Updates
- Service History

### Professional
- Document Verification
- Professional Services
- Appointment Scheduling
- Payment Integration
- Rating System

## Professional Services

1. Legal Aid
2. Financial Support
3. Mental Health
4. Weekend Tutoring
5. Pet Care

## Emergency Services

1. Accident Assistance
2. Elderly Care
3. Women Safety
4. Fire Emergency
5. Medical Emergency

## Security Features

- JWT Authentication
- Password Hashing
- Document Verification
- Location Privacy
- Payment Security

## Contributing

1. Fork the repository
2. Create your feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.
