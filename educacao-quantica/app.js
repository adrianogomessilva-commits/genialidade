"use strict";
document.querySelectorAll(".tab").forEach(button=>button.addEventListener("click",()=>{
 document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x===button));
 document.querySelectorAll(".panel").forEach(x=>x.classList.toggle("hidden",x.id!==button.dataset.tab));
}));
const element=document.getElementById("element"),info=document.getElementById("elementInfo");
element.addEventListener("change",()=>info.textContent=element.value);
const level=document.getElementById("level"),levelValue=document.getElementById("levelValue");
level.addEventListener("input",()=>{levelValue.textContent=level.value;document.querySelectorAll(".levels span").forEach((x,i)=>x.classList.toggle("selected",i===5-Number(level.value)))});
document.querySelectorAll(".answer").forEach(button=>button.addEventListener("click",()=>{
 const feedback=document.getElementById("feedback");
 feedback.textContent=button.dataset.correct==="true"?"Correto! Espectros registram transições entre estados de energia e fornecem evidências sobre a estrutura atômica.":"Ainda não. Pense em uma evidência que revele transições de energia.";
}));
