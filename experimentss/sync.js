const fs=require('fs');
fs.writeFileSync('secAstudent.txt','this is 2nd exp','utf-8');
console.log('file written successfully');

//read
const data=fs.readFileSync('secAstudent.txt','utf-8');
console.log('file content is giben ',data);

fs.appendFileSync('secAstudent.txt','\nthis is 2nd exp append','utf-8');
console.log('file content is appended');

// fs.unlinkSync('secAstudent.txt');
// console.log('file deleted successfully');

//folder create
fs.mkdirSync('newFolder');
console.log('folder created successfully');

// fs.rmdirSync('newFolder');
// console.log('fnew folder successfully');

if (fs.existsSync('secAstudent.txt')) {
    console.log('file exists');
}
else{
    console.log('file does not exist');
}   