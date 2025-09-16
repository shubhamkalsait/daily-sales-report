const mongoose = require('mongoose');
require('dotenv').config();

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/sales-tracker', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('Connected to MongoDB'))
.catch(err => console.error('MongoDB connection error:', err));

// Schemas
const repSchema = new mongoose.Schema({
  name: { type: String, required: true },
  weeklyConversionTarget: { type: Number, default: 0 },
  weeklyAdmissionTarget: { type: Number, default: 0 }
}, { timestamps: true });

const dailyRecordSchema = new mongoose.Schema({
  date: { type: Date, required: true },
  repId: { type: mongoose.Schema.Types.ObjectId, ref: 'Rep', required: true },
  performance: {
    leadsAttended: { type: Number, default: 0 },
    followUpsDone: { type: Number, default: 0 },
    pendingFollowUps: { type: Number, default: 0 },
    conversions: { type: Number, default: 0 },
    admissions: { type: Number, default: 0 },
    pendingLeads: { type: Number, default: 0 }
  },
  courseLeads: {
    cdec: { type: Number, default: 0 },
    aifs_cdec: { type: Number, default: 0 },
    x_dsaaai: { type: Number, default: 0 },
    x_dmai: { type: Number, default: 0 },
    uca: { type: Number, default: 0 },
    cdep: { type: Number, default: 0 },
    irrelevant: { type: Number, default: 0 },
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
    converted: { type: Number, default: 0 },
    total: { type: Number, default: 0 }
  }
}, { timestamps: true });

const Rep = mongoose.model('Rep', repSchema);
const DailyRecord = mongoose.model('DailyRecord', dailyRecordSchema);

async function seedData() {
  try {
    // Clear existing data
    await Rep.deleteMany({});
    await DailyRecord.deleteMany({});
    console.log('Cleared existing data');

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

    const rep3 = new Rep({
      name: 'Mike Johnson',
      weeklyConversionTarget: 8,
      weeklyAdmissionTarget: 6
    });
    await rep3.save();

    console.log('Created sample reps');

    // Create sample daily records for the last 7 days
    const today = new Date();
    for (let i = 0; i < 7; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      
      // Create records for each rep
      const reps = [rep1, rep2, rep3];
      for (const rep of reps) {
        const leadsAttended = Math.floor(Math.random() * 20) + 10;
        const conversions = Math.floor(Math.random() * 5) + 1;
        const admissions = Math.floor(conversions * 0.8);
        
        const record = new DailyRecord({
          date: date,
          repId: rep._id,
          performance: {
            leadsAttended: leadsAttended,
            followUpsDone: Math.floor(leadsAttended * 0.7),
            pendingFollowUps: Math.floor(leadsAttended * 0.3),
            conversions: conversions,
            admissions: admissions,
            pendingLeads: leadsAttended - conversions
          },
          courseLeads: {
            cdec: Math.floor(leadsAttended * 0.3),
            aifs_cdec: Math.floor(leadsAttended * 0.2),
            x_dsaaai: Math.floor(leadsAttended * 0.15),
            x_dmai: Math.floor(leadsAttended * 0.15),
            uca: Math.floor(leadsAttended * 0.1),
            cdep: Math.floor(leadsAttended * 0.05),
            irrelevant: Math.floor(leadsAttended * 0.05),
            total: leadsAttended
          },
          leadStatus: {
            untouched: Math.floor(leadsAttended * 0.2),
            warm: Math.floor(leadsAttended * 0.3),
            cold: Math.floor(leadsAttended * 0.2),
            irrelevant: Math.floor(leadsAttended * 0.05),
            dnp: Math.floor(leadsAttended * 0.05),
            joinLater: Math.floor(leadsAttended * 0.1),
            notInterested: Math.floor(leadsAttended * 0.05),
            converted: conversions,
            total: leadsAttended
          }
        });
        await record.save();
      }
    }

    console.log('Created sample daily records');
    console.log('Seed data created successfully!');
    console.log(`Created ${await Rep.countDocuments()} reps and ${await DailyRecord.countDocuments()} daily records`);
    
    process.exit(0);
  } catch (error) {
    console.error('Error seeding data:', error);
    process.exit(1);
  }
}

seedData();
