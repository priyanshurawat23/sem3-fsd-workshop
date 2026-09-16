const fs= require('fs').promises;
async function writeFile(){
    try{
        await fs.writeFile('promise.txt','hi');
        console.log('file created and data written successfully');
    } catch (error) {
        console.error('error', error);
    }
}
writeFile();

//readfile
async function readFile(){
    try{
        const data= await fs.readFile('promise.txt','utf-8');
        console.log('file content:');
        console.log(data);
    }
    catch (error) {
        console.error('error', error);
    }
}
readFile();


async function appendFile(){
    try{
        await fs.appendFile('promise.txt','\nwelcome to promise');
    }
    catch (error) {
        console.log('error', error);
    }  
}
appendFile();

//rename
async function renameFile(){
    try{
        await fs.rename('promise.txt','renamepromise1.txt');
        console.log('file renamed successfully');
    }
    catch (error) {
        console.error('error', error);
    }   
}
renameFile();

//delete
async function deleteFile(){
    
}