import mongoose from 'mongoose'
const O=mongoose.Schema.Types.ObjectId
const opt={timestamps:{createdAt:'created_at',updatedAt:'updated_at'}}
const vis={visibility:{type:String,enum:['public','private'],default:'public'}}
const G=[{_id:false,image_url:String,caption:String}]
export const User=mongoose.model('User',new mongoose.Schema({email:{type:String,unique:true},password_hash:String,role:{type:String,default:'admin'}}))
export const Cat=mongoose.model('Category',new mongoose.Schema({name:{type:String,required:true},slug:{type:String,unique:true,required:true},type:{type:String,default:'journal'}}).index({type:1,name:1}))
export const Journal=mongoose.model('Journal',new mongoose.Schema({title:{type:String,required:true},slug:{type:String,unique:true,required:true},excerpt:String,content:String,cover_image:String,byline:String,photo_credit:String,
 category_id:{type:O,ref:'Category',default:null},...vis,status:{type:String,enum:['draft','published'],default:'published'},published_at:Date,tags:[String],people:[{type:O,ref:'Person'}]},opt).index({visibility:1,status:1,published_at:-1}))
export const Person=mongoose.model('Person',new mongoose.Schema({name:{type:String,required:true},headline:String,nickname:String,slug:{type:String,unique:true,required:true},profile_image:String,photo_credit:String,relationship:String,byline:String,
 introduction:String,biography:String,first_met_date:Date,...vis,tags:[String],gallery:G},opt).index({visibility:1,created_at:-1}).index({visibility:1,name:1}))
export const Memory=mongoose.model('Memory',new mongoose.Schema({title:{type:String,required:true},slug:{type:String,unique:true,required:true},excerpt:String,description:String,byline:String,photo_credit:String,event_date:Date,...vis,
 gallery:G,people:[{type:O,ref:'Person'}]},opt).index({visibility:1,event_date:-1}))
export const About=mongoose.model('About',new mongoose.Schema({name:String,tagline:String,photo:String,location:String,email:String,bio:String,subheading:String,logo:String,logo_mode:{type:String,default:'beside'},favicon:String,ad_image:String,ad_link:String,ads:[{_id:false,image:String,link:String,pos:{type:Number,default:50}}],inline_ads:[{_id:false,image:String,link:String,pos:{type:Number,default:50}}],auto_inline_ad:{type:Boolean,default:false}},opt))
export const Upload=mongoose.model('Upload',new mongoose.Schema({data:{type:Buffer,required:true},type:{type:String,required:true}},opt))
