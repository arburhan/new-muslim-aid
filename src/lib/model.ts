import mongoose, { type Model, type Schema } from 'mongoose';

/**
 * Mongoose model তৈরি/পুনঃব্যবহার।
 * dev এ hot-reload হলে `mongoose.models` এ পুরনো schema থেকে যায় — তখন নতুন field
 * (যেমন volunteerStatus) strict mode এ চুপচাপ বাদ পড়ে, save "সফল" হলেও DB তে কিছু যায় না।
 * তাই dev এ প্রতিবার পুরনো model মুছে বর্তমান schema দিয়ে নতুন করে বানাই।
 */
export function defineModel<T>(name: string, schema: Schema<T>): Model<T> {
  if (process.env.NODE_ENV !== 'production' && mongoose.models[name]) {
    mongoose.deleteModel(name);
  }
  return (mongoose.models[name] as Model<T>) || mongoose.model<T>(name, schema);
}
