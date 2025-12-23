name="ibrahim" 
rank="peofessor"
bace_salary=6000
bounc=600.00
Deductions=300.00
    
print("-"*35)
print("|       official pyroll slip      |")
print("-"*35)
print(f"| name           :  {name}       |")
print(f"| rank           :  {rank}     |")
print("-"*35)
print(f"| base salary    :    ${bace_salary}       |")
print(f"| bouns          :  + ${bounc}      |")
print(f"| Deductions     :  - ${Deductions}      |")
print("-"*35)
print(f"| net salary     :    ${bace_salary+bounc-Deductions}     |")
print("-"*35)
