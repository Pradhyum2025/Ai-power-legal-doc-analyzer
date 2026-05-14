import mongoose from "mongoose";
import dotenv from "dotenv"
dotenv.config();

const MONGO_ATLAS_URI = process.env.MONGODB_ATLAS_URL;

export const connectDB = async()=>{
  try{
    await mongoose.connect(MONGO_ATLAS_URI);
    console.log("MongoDb conencted successfully!")
  }catch(error){
    console.log("Error while connecting to mongoDB")
  }
  
}