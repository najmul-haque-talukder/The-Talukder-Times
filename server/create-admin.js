// ব্যবহার: ADMIN_PASSWORD='আপনার-পাসওয়ার্ড' npm run create-admin   (পাসওয়ার্ড কোথাও সংরক্ষিত হয় না, শুধু hash হয়)
import 'dotenv/config'
import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import {User,Cat,Journal,Person,Memory} from './models.js'
const email=(process.env.ADMIN_EMAIL||'najmulhaquetalukder41@gmail.com').toLowerCase(),pw=process.env.ADMIN_PASSWORD
if(!process.env.MONGODB_URI){console.error('.env-এ MONGODB_URI দিন');process.exit(1)}
if(!pw||pw.length<10){console.error('ADMIN_PASSWORD দিন (কমপক্ষে ১০ অক্ষর)');process.exit(1)}
await mongoose.connect(process.env.MONGODB_URI)
await User.findOneAndUpdate({ email }, { password_hash: await bcrypt.hash(pw, 12), role: 'admin' }, { upsert: true })
const C = [['আমার প্রতিদিন', 'my-everyday'], ['জীবনের গল্প', 'life-stories'], ['আমার ভাবনা', 'thoughts'], ['অভিজ্ঞতা', 'experience'], ['শিক্ষা ও উপলব্ধি', 'learning'], ['ভ্রমণ', 'travel'], ['বিশেষ মুহূর্ত', 'special-moments'], ['অন্যান্য', 'others']]
for (const [name, slug] of C) await Cat.updateOne({ slug }, { name, slug, type: 'journal' }, { upsert: true })
if (process.env.SEED_DEMO) { // শুধু নমুনা — অ্যাডমিন প্যানেল থেকে মুছে ফেলুন
    const c = await Cat.findOne({ slug: 'my-everyday' })
    await Journal.updateOne({ slug: 'demo-journal' }, { title: '[নমুনা] একটি নমুনা দিনলিপি', excerpt: 'এটি শুধু লেআউট দেখানোর নমুনা।', content: 'নমুনা বিষয়বস্তু। এটি মুছে নিজের লেখা যোগ করুন।', category_id: c._id, visibility: 'public', status: 'published', published_at: new Date() }, { upsert: true })
    await Person.updateOne({ slug: 'demo-person' }, { name: '[নমুনা] নমুনা ব্যক্তি', relationship: 'বন্ধু', introduction: 'নমুনা প্রোফাইল।', biography: 'নমুনা জীবনী — প্রকৃত তথ্য নয়।', visibility: 'public' }, { upsert: true })
    await Memory.updateOne({ slug: 'demo-memory' }, { title: '[নমুনা] নমুনা স্মৃতি', description: 'নমুনা স্মৃতি।', event_date: new Date(), visibility: 'public' }, { upsert: true })
}
console.log('সম্পন্ন:', email); process.exit(0)
