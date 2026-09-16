const fs= require('fs');
fs.writeFile('sample.txt','welcome to full stack',(err)=>{
    if(err){
        console.log('error in file',err);
        return;
    }
    console.log('file written successfully');
}
)
fs.readFile('sample.txt','utf-8',(err,data)=>{
    if(err){
        console.log('error in file',err);
        return;
    }
    console.log('file content:');
    console.log(data);

}
)

//append
fs.appendFile('sample.txt','\nsemester.3',(err)=>{
    if(err){
        console.log('error updating file',err);
    }
    else{
        console.log('\n3.file updated successfully');
    }


}
)

//updated read
fs.readFile('sample.txt','utf-8',(err,data)=>{
    if(err){
        console.log('error in file',err);
        return;
    }
    console.log('file content:');
    console.log(data);
})

//delete
fs.unlink('example.txt',(err)=>{
    if(err){
        console.log('error in deleting file',err);
    }
    else{
        console.log('file deleted successfully');
    }
})
