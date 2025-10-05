
const { name } = require('ejs');
const mongoose = require('mongoose');
mongoose.connect('mongodb://localhost:27017/rest')
.then(() => {
    console.log('Connected to MongoDB');
}   
).catch((err) => {
    console.error('Error connecting to MongoDB', err);
}
);

const UserSchema = new mongoose.Schema({
    name:{
        type:String,
        required:true
    },
    email:{
        type:String,
        required:true,  
        unique:true
    },
    password:{  
        type:String,
        required:true
    },
    role:{
        type:String,
        enum:['admin','user'],
        required:true
    }
    
});


const User=mongoose.model('users',UserSchema);

const FoodSchema=new mongoose.Schema({
    image:{
        type:String,
        required:true
    },
    name:{ 
        type:String,
        required:true
    },
    description:{
        type:String,
        required:true
    },
    price:{
        type:Number,
        required:true
    }   

});
const Food=mongoose.model('foods',FoodSchema);

const CommentSchema=new mongoose.Schema({
    food_id:{
        type:mongoose.Schema.Types.ObjectId,
        ref:'foods',
        required:true
    },
    comment:{
        type:String,
        required:true
    },
    created_at:{
        type:Date,
        default:Date.now
    }
});
const Comment=mongoose.model('comment',CommentSchema);

module.exports={User,Food,Comment};