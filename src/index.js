const express=require('express');
const mongoose=require('mongoose');
const path=require('path'); 
const session = require('express-session');
const app=express();
const {User,Food,Comment}=require('./config');
const { name } = require('ejs');

//connect to mongodb
mongoose.connect('mongodb://localhost:27017/rest');
const db=mongoose.connection;

const PORT=5000;

app.set('view engine','ejs');
app.set('views', path.join(__dirname, '../views'));
app.use(express.static(path.join(__dirname,'public')));
app.use(express.urlencoded({extended:true}));
app.use(express.json());
app.use(session({
    secret: 'Restaurant',
    resave: false,
    saveUninitialized: true,
}));

function isLoggedIn(req,res,next){  
    if(req.session && req.session.userId){
        return next();
    }
    else{
        return res.redirect('/login');
    }
}
function isAdmin(req,res,next){
    if(req.session && req.session.role==='admin'){
        return next();
    }else{
        return res.status(403).send('Access denied');
    }
}



app.get('/',(req,res)=>{
    res.render('home');
});
app.get('/home',(req,res)=>{
    res.render('home');
});

app.get('/login',(req,res)=>{
    res.render('login');
});
app.get('/signup',(req,res)=>{
    res.render('signup');
});
app.get('/addfood',isAdmin,isLoggedIn,(req,res)=>{
    res.render('addfood');
});
app.get('/comments', (req,res)=>{
    res.render('comments');
});


app.post('/signup', async(req,res)=>{
    const userData={
        name:req.body.name,
        email:req.body.email,
        password:req.body.pw,
        role:req.body.role,
    }
    const existingUser=await User.findOne({email:userData.email});
    if(existingUser){
        return res.status(400).send('User with this email already exists');
    }
    else{
    User.create(userData).then((user)=>{
        res.redirect('/login');
    }).catch((err)=>{
        console.error('Error creating user',err);
        res.status(500).send('Error creating user');
    });

}});

app.post('/login', async(req,res)=>{
   const userData={
    email:req.body.email,
    password:req.body.pw,
    role:req.body.role,
   }
    const user=await User.findOne({email:userData.email, password:userData.password});
    if(user){
        const role=user.role;
        req.session.userId=user._id;
        req.session.role=user.role;
    if(role==='admin'){
        res.redirect('/admin')
    }
    else{
        res.redirect('/user');
    }       
    
    }else{
        res.status(401).send('Invalid credentials');    

   
}});

app.post('/addfood',isAdmin,isLoggedIn,async(req,res)=>{
    const foodData={
        image:req.body.picture,
        name:req.body.name,
        description:req.body.note,
        price:req.body.cost,
    };
    try{
        const newFood=new Food(foodData);
        await newFood.save();
        console.log(newFood);
        res.redirect('/admin');
    }catch(err){
        console.error('Error adding food item',err);
        res.status(500).send('Error adding food item');
    }

});

app.get('/user',isLoggedIn , async(req,res)=>{
  try{
    const foodData=await Food.find().lean();
    res.render('user',{foodData});
  }catch(err){
    console.error('Error fetching food items',err);
    res.status(500).send('Error fetching food items');
  } 
});
app.get('/admin',isAdmin,isLoggedIn, async(req,res)=>{
    try{
      const foodData=await Food.find().lean();
      res.render('admin',{foodData});
    }catch(err){
      console.error('Error fetching food items',err);
      res.status(500).send('Error fetching food items');
    }
    });
app.get('/admin/update/:id',isAdmin,isLoggedIn, async(req,res)=>{
    try{
        const foodItem=await Food.findById(req.params.id).lean();
        res.render('update',{foodItem});
    }catch(err){
        console.error('Error fetching food item',err);
        res.status(500).send('Error fetching food item');
    }
});   

app.post('/admin/update/:id',isAdmin,isLoggedIn, async(req,res)=>{
    const foodData={
        image:req.body.picture,
        name:req.body.name,
        description:req.body.note,
        price:req.body.cost,
    };
    try{
        await Food.findByIdAndUpdate(req.params.id, foodData);
        res.redirect('/admin');
    }catch(err){
        console.error('Error updating food item',err);
        res.status(500).send('Error updating food item');
    }
});

app.post('/admin/delete/:id',isAdmin,isLoggedIn, async(req,res)=>{
    try{
        await Food.findByIdAndDelete(req.params.id);
        res.redirect('/admin');
    }
    catch(err){
        console.error('Error deleting food item',err);
        res.status(500).send('Error deleting food item');
    }
});

app.get('/user/view/:id',isLoggedIn , async(req,res)=>{
    try{
        const foodItem=await Food.findById(req.params.id).lean();
        res.render('viewfood',{foodItem});
    }
    catch(err){ 
        console.error('Error fetching food item',err);
        res.status(500).send('Error fetching food item');
    }
});
app.get('/user/comment/:id',isLoggedIn , async(req,res)=>{
    try{
        const foodItem=await Food.findById(req.params.id).lean();
        res.render('comment',{foodItem});
    }
    catch(err){
        console.error('Error fetching food item',err);
        res.status(500).send('Error fetching food item');
    }
});

app.post('/user/comment/:id',isLoggedIn , async(req,res)=>{
    const commentData={
        food_id:req.params.id,  
        comment:req.body.comment,
    };
    try{
        const newComment=new Comment(commentData);
        await newComment.save();
        console.log(newComment);
        res.redirect('/user');
    }catch(err){
        console.error('Error adding comment',err);
        res.status(500).send('Error adding comment');
    }
});

app.get('/user/comments/:id',isLoggedIn , async (req, res) => {
  try {
    const commentData = await Comment.find()
      .populate('food_id')  
      .sort({ createdAt: -1 });

    res.render('comments', { commentData }); 
  } catch (err) {
    console.error('Error fetching comments', err);
    res.status(500).send('Error fetching comments');
  }
});
app.get('/admin/comments/:id',isAdmin,isLoggedIn, async (req, res) => {
  try {
    const commentData = await Comment.find()
     .populate('food_id')  
      .sort({ createdAt: -1 });

    res.render('admincomments', { commentData }); 
    } 
    catch (err) {   
    console.error('Error fetching comments', err);
    res.status(500).send('Error fetching comments');
  }
});


app.post('/admin/deletecomment/:id',isAdmin,isLoggedIn, async(req,res)=>{
    try{
        await Comment.findByIdAndDelete(req.params.id);
        res.redirect('/admin/comments/'+req.params.id);
    }
    catch(err){
        console.error('Error deleting comment',err);
        res.status(500).send('Error deleting comment');
    }   
});
app.get('/logout',(req,res)=>{
    req.session.destroy((err)=>{
        if(err){
            console.error('Error destroying session',err);
        }
        res.redirect('/login');
    });
}
);







app.listen(PORT,()=>{
    console.log(`Server is running on http://localhost:${PORT}`);
});

