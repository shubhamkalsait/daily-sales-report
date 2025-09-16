const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const XLSX = require('xlsx');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('.'));

// MongoDB Atlas connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/sales-tracker', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('Connected to MongoDB Atlas'))
.catch(err => console.error('MongoDB connection error:', err));

// Mongoose Schemas
const repSchema = new mongoose.Schema({
  name: { type: String, required: true },
  weeklyConversionTarget: { type: Number, default: 0 },
  weeklyAdmissionTarget: { type: Number, default: 0 }
}, { timestamps: true });

const dailyRecordSchema = new mongoose.Schema({
  date: { type: Date, required: true },
  repId: { type: mongoose.Schema.Types.ObjectId, ref: 'Rep', required: true },
  performance: {
    newLeadsAttended: { type: Number, default: 0 },
    newLeadsPending: { type: Number, default: 0 },
    oldFollowUpsDone: { type: Number, default: 0 },
    oldFollowUpsPending: { type: Number, default: 0 },
    totalConversions: { type: Number, default: 0 },
    totalAdmissions: { type: Number, default: 0 },
    totalLeadsAttended: { type: Number, default: 0 } // Calculated field
  },
  courseLeads: {
    cdec: { type: Number, default: 0 },
    x_dsaaai: { type: Number, default: 0 },
    aifs_cdec: { type: Number, default: 0 },
    x_dmai: { type: Number, default: 0 },
    uca: { type: Number, default: 0 },
    cdep: { type: Number, default: 0 },
    for_all_courses: { type: Number, default: 0 },

    total: { type: Number, default: 0 }
  },
  leadStatus: {
    untouched: { type: Number, default: 0 },
    warm: { type: Number, default: 0 },
    cold: { type: Number, default: 0 },
    irrelevant: { type: Number, default: 0 },
    dnp: { type: Number, default: 0 },
    joinLater: { type: Number, default: 0 },
    notInterested: { type: Number, default: 0 },

    total: { type: Number, default: 0 }
  }
}, { timestamps: true });

const Rep = mongoose.model('Rep', repSchema);
const DailyRecord = mongoose.model('DailyRecord', dailyRecordSchema);

// Helper function to get week start (Monday)
function getWeekStart(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(d.setDate(diff));
}

// Helper function to get week end (Sunday)
function getWeekEnd(date) {
  const weekStart = getWeekStart(date);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 6);
  return weekEnd;
}

// Fixed validation helper - excludes 'total' field to avoid double counting
function validateDailyRecord(data) {
  const { courseLeads, leadStatus, performance } = data;
  
  // Calculate totals excluding the 'total' field to avoid double counting
  const courseTotal = Object.keys(courseLeads).reduce((sum, key) => {
    if (key !== 'total') {
      return sum + (typeof courseLeads[key] === 'number' ? courseLeads[key] : 0);
    }
    return sum;
  }, 0);
  
  const leadStatusTotal = Object.keys(leadStatus).reduce((sum, key) => {
    if (key !== 'total') {
      return sum + (typeof leadStatus[key] === 'number' ? leadStatus[key] : 0);
    }
    return sum;
  }, 0);
  
  // Rule 1: Total New Leads (Course-wise) === New Leads Attended (Performance)
  if (courseTotal !== performance.newLeadsAttended) {
    return { valid: false, error: 'Course new leads total must equal new leads attended' };
  }
  
  // Rule 2: Total Leads (Lead Status) === Total Leads Attended (Performance)
  const totalLeadsAttended = performance.newLeadsAttended + performance.oldFollowUpsDone;
  if (leadStatusTotal !== totalLeadsAttended) {
    return { valid: false, error: 'Lead status total must equal total leads attended' };
  }
  
  return { valid: true };
}
// API Routes

// Reps CRUD
app.post('/api/reps', async (req, res) => {
  try {
    const rep = new Rep(req.body);
    await rep.save();
    res.json(rep);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.get('/api/reps', async (req, res) => {
  try {
    const reps = await Rep.find().sort({ name: 1 });
    res.json(reps);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/reps/:id', async (req, res) => {
  try {
    const rep = await Rep.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!rep) return res.status(404).json({ error: 'Rep not found' });
    res.json(rep);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.delete('/api/reps/:id', async (req, res) => {
  try {
    const rep = await Rep.findByIdAndDelete(req.params.id);
    if (!rep) return res.status(404).json({ error: 'Rep not found' });
    res.json({ message: 'Rep deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Daily Records
app.post('/api/daily', async (req, res) => {
  try {
    // Course total should match new leads attended before validation
    req.body.performance.totalLeadsAttended = req.body.performance.newLeadsAttended + req.body.performance.oldFollowUpsDone;
    
    const validation = validateDailyRecord(req.body);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }
    
    const dailyRecord = new DailyRecord(req.body);
    await dailyRecord.save();
    await dailyRecord.populate('repId', 'name');
    res.json(dailyRecord);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.get('/api/daily', async (req, res) => {
  try {
    const { date, repId } = req.query;
    let query = {};
    
    if (date) {
      const startDate = new Date(date);
      const endDate = new Date(date);
      endDate.setDate(endDate.getDate() + 1);
      query.date = { $gte: startDate, $lt: endDate };
    }
    
    if (repId) {
      query.repId = repId;
    }
    
    const records = await DailyRecord.find(query).populate('repId', 'name').sort({ date: -1 });
    res.json(records);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Report generation
app.get('/api/report/daily', async (req, res) => {
  try {
    const { date, repId } = req.query;
    const reportDate = date ? new Date(date) : new Date();
    
    let query = {};
    if (repId) {
      query.repId = repId;
    }
    
    // Get daily records for the specified date
    const startDate = new Date(reportDate);
    const endDate = new Date(reportDate);
    endDate.setDate(endDate.getDate() + 1);
    query.date = { $gte: startDate, $lt: endDate };
    
    const dailyRecords = await DailyRecord.find(query).populate('repId', 'name');
    
    // Calculate totals
    const totals = {
      newLeadsAttended: 0,
      newLeadsPending: 0,
      oldFollowUpsDone: 0,
      oldFollowUpsPending: 0,
      totalConversions: 0,
      totalAdmissions: 0,
      totalLeadsAttended: 0,
      courseLeads: {
        cdec: 0, x_dsaaai: 0, aifs_cdec: 0, x_dmai: 0, uca: 0, cdep: 0, other: 0, all_courses: 0, total: 0
      },
      leadStatus: {
        untouched: 0, warm: 0, cold: 0, irrelevant: 0, dnp: 0, joinLater: 0, notInterested: 0, converted: 0, total: 0
      }
    };
    
    dailyRecords.forEach(record => {
      totals.newLeadsAttended += record.performance.newLeadsAttended;
      totals.newLeadsPending += record.performance.newLeadsPending;
      totals.oldFollowUpsDone += record.performance.oldFollowUpsDone;
      totals.oldFollowUpsPending += record.performance.oldFollowUpsPending;
      totals.totalConversions += record.performance.totalConversions;
      totals.totalAdmissions += record.performance.totalAdmissions;
      totals.totalLeadsAttended += record.performance.totalLeadsAttended;
      
      Object.keys(totals.courseLeads).forEach(key => {
        totals.courseLeads[key] += record.courseLeads[key] || 0;
      });
      
      Object.keys(totals.leadStatus).forEach(key => {
        totals.leadStatus[key] += record.leadStatus[key] || 0;
      });
    });
    
    // Calculate percentages
    const percentages = {
      conversionRate: totals.totalLeadsAttended > 0 ? (totals.totalConversions / totals.totalLeadsAttended * 100).toFixed(2) : 0,
      admissionRate: totals.totalLeadsAttended > 0 ? (totals.totalAdmissions / totals.totalLeadsAttended * 100).toFixed(2) : 0,
      followUpRate: totals.totalLeadsAttended > 0 ? (totals.oldFollowUpsDone / totals.totalLeadsAttended * 100).toFixed(2) : 0
    };
    
    // Get weekly totals for the current week
    const weekStart = getWeekStart(reportDate);
    const weekEnd = getWeekEnd(reportDate);
    
    const weeklyQuery = {
      date: { $gte: weekStart, $lte: weekEnd }
    };
    if (repId) {
      weeklyQuery.repId = repId;
    }
    
    const weeklyRecords = await DailyRecord.find(weeklyQuery);
    const weeklyTotals = {
      conversions: weeklyRecords.reduce((sum, record) => sum + record.performance.totalConversions, 0),
      admissions: weeklyRecords.reduce((sum, record) => sum + record.performance.totalAdmissions, 0)
    };
    
    res.json({
      date: reportDate,
      records: dailyRecords,
      totals,
      percentages,
      weeklyTotals
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Export to Excel
app.get('/api/export', async (req, res) => {
  try {
    const records = await DailyRecord.find().populate('repId', 'name').sort({ date: -1 });
    
    // Prepare data for Excel
    const excelData = records.map(record => ({
      'Date': record.date.toISOString().split('T')[0],
      'Rep Name': record.repId ? record.repId.name : 'Unknown',
      'Rep ID': record.repId ? record.repId._id : 'N/A',
      'New Leads Attended': record.performance.newLeadsAttended,
      'New Leads Pending': record.performance.newLeadsPending,
      'Old Follow-ups Done': record.performance.oldFollowUpsDone,
      'Old Follow-ups Pending': record.performance.oldFollowUpsPending,
      'Total Conversions': record.performance.totalConversions,
      'Total Admissions': record.performance.totalAdmissions,
      'Total Leads Attended': record.performance.totalLeadsAttended,
      'CDEC': record.courseLeads.cdec,
      'X-DSAAI': record.courseLeads.x_dsaaai,
      'AIFS-CDEC': record.courseLeads.aifs_cdec,
      'X-DMAI': record.courseLeads.x_dmai,
      'UCA': record.courseLeads.uca,
      'CDEP': record.courseLeads.cdep,
      'FOR-ALL-COURSES': record.courseLeads.for_all_courses,
      
      'Course Total': record.courseLeads.total,
      'Untouched': record.leadStatus.untouched,
      'Warm': record.leadStatus.warm,
      'Cold': record.leadStatus.cold,
      'Irrelevant (Status)': record.leadStatus.irrelevant,
      'DNP': record.leadStatus.dnp,
      'Join Later': record.leadStatus.joinLater,
      'Not Interested': record.leadStatus.notInterested,
      
      'Status Total': record.leadStatus.total,
      'Created At': record.createdAt.toISOString().split('T')[0],
      'Updated At': record.updatedAt.toISOString().split('T')[0]
    }));
    
    // Create workbook and worksheet
    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(excelData);
    
    // Set column widths for better readability
    const columnWidths = [
      { wch: 12 }, // Date
      { wch: 15 }, // Rep Name
      { wch: 25 }, // Rep ID
      { wch: 18 }, // New Leads Attended
      { wch: 18 }, // New Leads Pending
      { wch: 18 }, // Old Follow-ups Done
      { wch: 20 }, // Old Follow-ups Pending
      { wch: 18 }, // Total Conversions
      { wch: 18 }, // Total Admissions
      { wch: 20 }, // Total Leads Attended
      { wch: 8 },  // CDEC
      { wch: 10 }, // X-DSAAI
      { wch: 12 }, // AIFS-CDEC
      { wch: 10 }, // X-DMAI
      { wch: 8 },  // UCA
      { wch: 8 },  // CDEP
      { wch: 8 },  // Other
      { wch: 12 }, // All Courses
      { wch: 12 }, // Course Total
      { wch: 10 }, // Untouched
      { wch: 8 },  // Warm
      { wch: 8 },  // Cold
      { wch: 18 }, // Irrelevant (Status)
      { wch: 8 },  // DNP
      { wch: 12 }, // Join Later
      { wch: 15 }, // Not Interested
      { wch: 10 }, // Converted
      { wch: 12 }, // Status Total
      { wch: 12 }, // Created At
      { wch: 12 }  // Updated At
    ];
    
    worksheet['!cols'] = columnWidths;
    
    // Add worksheet to workbook
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Sales Data');
    
    // Generate Excel buffer
    const excelBuffer = XLSX.write(workbook, { 
      type: 'buffer', 
      bookType: 'xlsx',
      compression: true 
    });
    
    // Set headers for Excel download
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="sales-data.xlsx"');
    res.setHeader('Content-Length', excelBuffer.length);
    
    // Send Excel file
    res.send(excelBuffer);
    
  } catch (error) {
    console.error('Export error:', error);
    res.status(500).json({ error: 'Failed to export data' });
  }
});

// Seed data endpoint (for testing)
app.get('/api/seed', async (req, res) => {
  try {
    // Clear existing data
    await Rep.deleteMany({});
    await DailyRecord.deleteMany({});
    
    // Create sample reps
    const rep1 = new Rep({
      name: 'John Doe',
      weeklyConversionTarget: 10,
      weeklyAdmissionTarget: 8
    });
    await rep1.save();
    
    const rep2 = new Rep({
      name: 'Jane Smith',
      weeklyConversionTarget: 12,
      weeklyAdmissionTarget: 10
    });
    await rep2.save();
    
    // Create sample daily records
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    const record1 = new DailyRecord({
      date: today,
      repId: rep1._id,
      performance: {
        newLeadsAttended: 12,
        newLeadsPending: 3,
        oldFollowUpsDone: 8,
        oldFollowUpsPending: 2,
        totalConversions: 3,
        totalAdmissions: 2,
        totalLeadsAttended: 20 // 12 + 8
      },
      courseLeads: {
        cdec: 5, x_dsaaai: 2, aifs_cdec: 3, x_dmai: 4, uca: 3, cdep: 2, other: 1, all_courses: 0, total: 20
      },
      leadStatus: {
        untouched: 5, warm: 8, cold: 3, irrelevant: 1, dnp: 1, joinLater: 1, notInterested: 1, converted: 3, total: 20
      }
    });
    await record1.save();
    
    res.json({ message: 'Sample data created successfully', reps: [rep1, rep2], records: [record1] });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Serve the main HTML file
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
