#part_one : from 10-18

#Q.1

print(' hello '"osama"', how are you doing \ """ your age is "38""+and your cuntry is :egypt ')

#Q.2
print(' hello '"osama"', how are you doing \n' \
'\ """ your age is "38"\n' \
'"+and your cuntry is :egypt ')
#Q.3
name="elzero"
print("the second letter is : ")
#Q.4
print("the".lstrip("e"))

#Q.5
namr="#@#@elzero#@#@"
print(namr.strip("@#"))
#Q.6
numa=9
numb=15
numc=130
numd=950
num=1500
print(numa,numb,numc,numd,num)
print(numb)
print(numc)
print(numd)
print(num)
#Q.7
last_name="osama_elzero"
print(name.zfill(20))
print(last_name.zfill(20))
#Q.8
print("oSaMA")
print("ElZerO")
#Q.9
msg = "I Love Python And Although Love Elzero Web School"
print(msg)
#Q.10
name = "Elzero"
print(name.index("z"))
#Q.11
msg = "I love Python And Although <3 Elzero Web School"
print(msg)
#Q.12
msg = "I love Python And Although <3 Elzero Web School"
print(msg)
#Q.13
name = "Osama"
age = 38
country = "Egypt"

print(f"hi my name is {name} and my age is {age} and i'm from {country}")

print("="*60)

# part tow : from 19-25

#Q.1
print("int")
print("float")
#Q.2
1+2j
#Q.3
num=10
print(float(num))
#Q.4
num = 159.650

print(int(num))
print(type(num))
# Q.5
100 - 115 == -15
50 * 30 == 1500
21 // 4 == 1
110 / 11 == 10
97 / 20 == 4
#Q.6
friends = ["Osama", "Ahmed", "Sayed", "Ali", "Mahmoud"]

print(friends.extend("1"))
#Q.7
friends.pop
print(friends)
#Q.8
#friends.pop(-1,4)
print(friends)
#Q.9
#friends.appen(["osama ","osama"])
friends
print(friends)
#Q.10
#friends.appen(["farse"])
print(friends)
#Q.11
friends
print(friends)
#Q.12
friendse = ["Ahmed", "Sayed"]
employees = ["Samah", "Eman"]
school = ["Ramy", "Shady"]

friendse.append([employees,school])
print(friendse)
#Q.13
friends.reverse()
print(friends)
#Q.14

print(len(friends))
#Q.15
technologies = ["Html", "CSS", "JS", "Python", ["Django", "Flask", "Web"]]
print(technologies.pop())
#Q.16
friendss= ("Osama", "Ahmed", "Sayed")
print(friendss)
print(type(friendss))
#Q.17
tup=("ahmad")
friendss.count
print(friendss)

#Q.18
m=(5,7)
mytupel=(1,2,3,4,)
print(mytupel)


# part_three : 26-32

#Q.1
my_list = [1, 2, 3, 4, 5, 1]
une_list= [1, 2, 3, 4, 5]
print(une_list)
print(type(une_list))
print(une_list.pop(0))
print(une_list.pop(0))
print(une_list.pop(0))
print(une_list.pop(0))
# Needed Output

# 1, 2, 3, 4, 5
# <class 'list'>
# 1, 2, 3, 4

#Q.2
nums = {"1", "2", "3"}
letters = {"A", "B", "C"}

# Needed Output

# {1, 2, 3, "A", "B", "C"}
# {1, 2, 3, "A", "B", "C"}
# {1, 2, 3, "A", "B", "C"}
#nums.intersection(letters)
#nums.update(letters)
print(nums.intersection(letters))
print(nums.update(letters))

print(nums.union(letters))

#Q.3
my_set = {1, 2, 3}
letters = {"A", "B", }

# Needed Output

# {1, 2, 3}
# set()
# {"A", "B"}
print(my_set)
print(my_set.intersection(letters))
letters.discard("C")
print(letters)

#Q.4
set_one = {1, 2, 3}
set_two = {1, 2, 3, 4, 5, 6}

#set_one.isdisjoint(set_two)
print(set_two.isdisjoint(set_one))

#Q.5
my_dict={
    "html progress is :":"90%"  ,
    "css progress is :" :"70%",
    "python progress is :":"50%",
    "ai progress is :":"30%"
}
print(my_dict)

# part_four : 33-40

#Q.1
print(bool(1))
print(bool(True))
print(bool("hi bro!"))
print(bool(100==100))
print(bool(0))
print(bool(""))
print(bool(False))
print(bool())

#Q.2
print("==========")
html = 80
css = 60
javascript = 70

h=html,css,javascript

print(bool(html>50))
print(bool(css>50))
print(bool(javascript>50))

#Q.3
print("=-=-=-=-=-=-=-=")
num_one = 10
num_two = 20
num = 20

print(bool(num_one<num_two))
print(bool(num>num_two))
#Q.4
print("/\_/\_/\_/\_/\ ")
num_one = 10
num_two = 20
re=num_one+num_two
print(re)
print(re**3)
print(re**3 -26000 )
r=re**3 -26000
print(r/5)
str(r)
print(type(str(r)))

30
27000
1000
200.0
print("|=-++-=|=|=-++-=|")
 
#Q.5

#name=input("write your name ").strip().capitalize()
print(f"hi {name} how are you!")

#Q.6

#age=int(input("write your age"))
if age<16:
    print("Hello Your Age Is Under 16, Some Articles Is Not Suitable For You")
else:
    print(f"Hello Your Age Is {age}, All Articles Is Suitable For You")

#Q.7

#names=input("what is your first name ?").strip().capitalize()
#namew=input("what is your last name ?").strip().capitalize()
#namew.find("G")
#print(f"hello {names} {namew}")

#Q.8
emil=input("write your email").strip().lower()
emil.lstrip()


