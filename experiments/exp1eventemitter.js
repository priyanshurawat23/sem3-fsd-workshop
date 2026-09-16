const EventEmitter = require('events');
const myemitter = new EventEmitter();
myemitter.on('greet', (name) => {
    console.log(`Hello, ${name}! welcome to node.js`);
});
myemitter.on('exit',() => {
    console.log('application closed');
});
myemitter.emit('greet', '2nd year student');
myemitter.emit('exit');