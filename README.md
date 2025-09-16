# Sales Team Tracker

A simple, production-ready Sales Team Tracker built with HTML/CSS/JS frontend and Node.js/Express backend with MongoDB Atlas integration.

## Features

### Frontend Features
- **Manage Sales Representatives**: Add, edit, delete sales reps with weekly targets
- **Daily Data Entry**: Comprehensive form for daily performance tracking
- **Real-time Validation**: Ensures data consistency across all fields
- **Interactive Reports**: Generate reports with charts and analytics
- **Data Export**: Export all data to Excel format
- **Responsive Design**: Mobile-friendly interface

### Backend Features
- **RESTful API**: Complete CRUD operations for reps and daily records
- **MongoDB Atlas Integration**: Cloud database with Mongoose ODM
- **Data Validation**: Server-side validation for data integrity
- **Report Generation**: Aggregated reports with percentages and weekly totals
- **Excel Export**: Server-side Excel generation for data export

## Tech Stack

- **Frontend**: HTML5, CSS3, Vanilla JavaScript, Chart.js
- **Backend**: Node.js, Express.js
- **Database**: MongoDB Atlas
- **Dependencies**: Mongoose, CORS, dotenv, csv-writer

## Prerequisites

- Node.js (v14 or higher)
- MongoDB Atlas account
- Git

## Installation & Setup

### 1. Clone the Repository

```bash
git clone <repository-url>
cd CRM-app
```

### 2. Install Dependencies

```bash
npm install
```

### 3. MongoDB Atlas Setup

1. **Create a MongoDB Atlas Account**
   - Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
   - Sign up for a free account

2. **Create a New Cluster**
   - Click "Build a Database"
   - Choose "FREE" tier (M0 Sandbox)
   - Select a cloud provider and region
   - Name your cluster (e.g., "sales-tracker-cluster")

3. **Create Database User**
   - Go to "Database Access" in the left sidebar
   - Click "Add New Database User"
   - Choose "Password" authentication
   - Create a username and strong password
   - Grant "Read and write to any database" privileges

4. **Whitelist Your IP Address**
   - Go to "Network Access" in the left sidebar
   - Click "Add IP Address"
   - Choose "Add Current IP Address" or "Allow Access from Anywhere" (0.0.0.0/0)

5. **Get Connection String**
   - Go to "Clusters" in the left sidebar
   - Click "Connect" on your cluster
   - Choose "Connect your application"
   - Copy the connection string

### 4. Environment Configuration

1. **Create Environment File**
   ```bash
   cp .env.example .env
   ```

2. **Update .env File**
   ```env
   MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/sales-tracker?retryWrites=true&w=majority
   PORT=3000
   ```
   
   Replace:
   - `<username>` with your database username
   - `<password>` with your database password
   - `<cluster-url>` with your cluster URL from MongoDB Atlas

### 5. Start the Application

```bash
# Development mode (with auto-restart)
npm run dev

# Production mode
npm start
```

The application will be available at `http://localhost:3000`

## Usage Guide

### 1. Adding Sales Representatives

1. Navigate to the "Manage Sales Representatives" section
2. Fill in the rep details:
   - Name
   - Weekly Conversion Target
   - Weekly Admission Target
3. Click "Add Rep"

### 2. Daily Data Entry

1. Go to the "Daily Data Entry" section
2. Select the date (defaults to today)
3. Choose a sales representative
4. Fill in performance numbers:
   - Total Leads Attended
   - Total Follow-ups Done
   - Pending Follow-ups
   - Total Conversions
   - Total Admissions
   - Pending Leads

5. Enter course-wise leads:
   - CDEC, AIFS-CDEC, X-DSAAI, X-DMAI, UCA, CDEP, Irrelevant
   - Total is calculated automatically

6. Enter lead status counts:
   - Untouched, Warm, Cold, Irrelevant, DNP, Join Later, Not Interested, Converted
   - Total is calculated automatically

7. The system validates that course totals equal status totals and leads attended
8. Click "Save Daily Data"

### 3. Generating Reports

1. Click "Generate Today's Report" button
2. Select the report date
3. Choose a specific rep or "All Reps"
4. View the report with:
   - Summary cards with key metrics
   - Performance bar chart
   - Course-wise lead distribution pie chart
   - Weekly totals for conversions and admissions

### 4. Exporting Data

1. Click "Export Excel" button
2. A Excel file will be downloaded with all daily records
3. The file includes all performance metrics, course data, and lead status information

## API Endpoints

### Sales Representatives
- `POST /api/reps` - Create a new rep
- `GET /api/reps` - Get all reps
- `PUT /api/reps/:id` - Update a rep
- `DELETE /api/reps/:id` - Delete a rep

### Daily Records
- `POST /api/daily` - Create a daily record
- `GET /api/daily` - Get daily records (with optional date and repId filters)

### Reports & Export
- `GET /api/report/daily` - Generate daily report
- `GET /api/export` - Export all data as Excel

### Utility
- `GET /api/seed` - Create sample data for testing

## Data Validation

The application includes comprehensive validation:

1. **Frontend Validation**:
   - Course leads total must equal lead status total
   - Course leads total must equal leads attended
   - Real-time calculation and validation

2. **Backend Validation**:
   - Server-side validation of all data
   - MongoDB schema validation
   - Error handling and user feedback

## Database Schema

### Reps Collection
```javascript
{
  _id: ObjectId,
  name: String,
  weeklyConversionTarget: Number,
  weeklyAdmissionTarget: Number,
  createdAt: Date,
  updatedAt: Date
}
```

### Daily Records Collection
```javascript
{
  _id: ObjectId,
  date: Date,
  repId: ObjectId (reference to Reps),
  performance: {
    leadsAttended: Number,
    followUpsDone: Number,
    pendingFollowUps: Number,
    conversions: Number,
    admissions: Number,
    pendingLeads: Number
  },
  courseLeads: {
    cdec: Number,
    aifs_cdec: Number,
    x_dsaaai: Number,
    x_dmai: Number,
    uca: Number,
    cdep: Number,
    irrelevant: Number,
    total: Number
  },
  leadStatus: {
    untouched: Number,
    warm: Number,
    cold: Number,
    irrelevant: Number,
    dnp: Number,
    joinLater: Number,
    notInterested: Number,
    converted: Number,
    total: Number
  },
  createdAt: Date,
  updatedAt: Date
}
```

## Troubleshooting

### Common Issues

1. **MongoDB Connection Error**
   - Verify your MongoDB Atlas connection string
   - Check if your IP address is whitelisted
   - Ensure your database user has proper permissions

2. **Port Already in Use**
   - Change the PORT in your .env file
   - Kill any process using port 3000: `lsof -ti:3000 | xargs kill -9`

3. **CORS Issues**
   - The application includes CORS middleware
   - If issues persist, check your browser's developer console

4. **Chart.js Not Loading**
   - Ensure you have an internet connection
   - Chart.js is loaded from CDN

### Getting Sample Data

To populate the database with sample data for testing:

```bash
# Visit this URL in your browser or use curl
curl http://localhost:3000/api/seed
```

## Development

### Project Structure
```
CRM-app/
├── server.js          # Express server and API routes
├── index.html         # Frontend HTML
├── styles.css         # CSS styling
├── main.js           # Frontend JavaScript
├── package.json      # Dependencies and scripts
├── .env.example      # Environment variables template
└── README.md         # This file
```

### Adding New Features

1. **Backend**: Add new routes in `server.js`
2. **Frontend**: Add new functions in `main.js`
3. **Styling**: Update `styles.css` for new UI elements
4. **Database**: Modify schemas in `server.js` if needed

## License

MIT License - feel free to use this project for your own needs.

## Support

For issues or questions:
1. Check the troubleshooting section above
2. Review the browser console for errors
3. Check the server logs for backend issues
4. Ensure all dependencies are properly installed

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

---

**Happy Tracking!** 🚀
