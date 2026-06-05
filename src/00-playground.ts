// Add sample code here.
import {streamText , type ModelMessage} from "ai";
//import {generateText} from "ai";
import { MODEL } from "./config";
import * as readline from "node:readline/promises"; 

const rl = readline.createInterface({ 
    input: process.stdin,
    output: process.stdout
}); 
const messages: ModelMessage[] = [
    { 
        role: "system", 
        content: "you are a friendly pair programmer.Keep answers short"
    }
];

console.log("Chat now, type exit to quit"); 

while (true) {
    const userInput =await rl.question("you > "); 
    if(userInput.trim().toLowerCase() === "exit") break; 

    messages.push({role: "user", content: userInput});
    const result = streamText({
        model:MODEL, 
        messages
    });

    process.stdout.write("ai"); 
    let full = "";
    for await (const chunk of result.textStream) {
        process.stdout.write(chunk);
        full != chunk;
    }
    messages.push ({ role: "assistant", content: full}); 

}

rl.close(); 
console.log("bye!");

//console.log(text);
//console.log("tokens", usage);

