#=============================
#==== to do lest progect  ====
#=============================
# (avd) add or veiw or finsh input  
avd=input("[1 add task], [2 veiw task], [3 finish task]")

name_task=input("what is task name ?")
difficulty=input("what is task difficulty?")
task_time=input("what is task time?")

to_do_list=[]

def add_task():
  
   name_task=input("what is task name ?")
   difficulty=input("what is task difficulty?")
   task_time=input("what is task time?")

   return{
      "task name":name_task,
      "difficulty":difficulty,
      "task time":task_time
   }


def takid_add_task():
   global to_do_list

   new_task=add_task()

   to_do_list.append(new_task)

   print(to_do_list)
   
#takid_add_task()


if avd == 1 or "1" or "add" or "add task":
   takid_add_task()
   