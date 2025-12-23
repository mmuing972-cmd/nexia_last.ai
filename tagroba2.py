import random

# ==========================================
# 1. إنشاء قاعدة البيانات (Data Generation)
# ==========================================
def get_employees_list():
    LOCATIONS = {1: "Riyadh", 2: "Jeddah", 3: "Dammam", 4: "Neom"}
    MAJORS = {1: "Engineering", 2: "Management", 3: "Accounting", 4: "IT", 5: "HR"}
    LEVELS = {1: "CEO", 2: "Director", 3: "Manager", 4: "Senior", 5: "Junior"}
    
    SUB_MAJORS = {
        1: [(11, "Civil"), (12, "Arch"), (13, "Electrical")],
        2: [(21, "Marketing"), (22, "Ops"), (23, "Planning")],
        3: [(31, "Audit"), (32, "Tax"), (33, "Costing")],
        4: [(41, "Coding"), (42, "Network"), (43, "Security")],
        5: [(51, "Recruiting"), (52, "Payroll"), (53, "Training")]
    }

    dataset = []
    
    print("Generating database...", end=" ")
    for i in range(1, 101):
        year = random.randint(2015, 2025)
        loc_id = random.choice(list(LOCATIONS.keys()))
        major_id = random.choice(list(MAJORS.keys()))
        level_id = random.choice(list(LEVELS.keys()))
        
        sub_tuple = random.choice(SUB_MAJORS[major_id])
        sub_id, sub_name = sub_tuple

        # تكوين الرقم الوظيفي
        yy = str(year)[-2:]
        seq = str(i).zfill(3)
        emp_id = f"{yy}{loc_id}{major_id}{level_id}{sub_id}{seq}"

        record = {
            "id": emp_id,
            "name": f"Employee_{seq}",
            "hiring_year": str(year),
            "location": LOCATIONS[loc_id],
            "major": MAJORS[major_id],
            "sub_major": sub_name,
            "level": LEVELS[level_id]
        }
        dataset.append(record)
    print("Done! (100 Employees Created)\n")
    return dataset

# ==========================================
# 2. محرك البحث (يدعم الأرقام والكلمات)
# ==========================================
def search_employees(db, query):
    results = []
    # تقسيم النص إلى كلمات وأرقام
    search_terms = query.lower().split()
    
    for emp in db:
        # ندمج كل بيانات الموظف (الرقم، الاسم، الموقع...) في نص واحد
        # هذا يسمح بالبحث عن أي جزء من الرقم الوظيفي
        emp_full_text = " ".join([str(v) for v in emp.values()]).lower()
        
        # الشرط: يجب أن تكون كل كلمات البحث موجودة في بيانات الموظف
        if all(term in emp_full_text for term in search_terms):
            results.append(emp)
            
    return results

# ==========================================
# 3. عرض النتائج
# ==========================================
def display_results(results):
    if not results:
        print(">> No results found matching ALL criteria.")
        return

    print(f">> Found {len(results)} matches:")
    print("-" * 105)
    print(f"{'ID (Job Number)':<16} | {'Name':<12} | {'Location':<10} | {'Major':<15} | {'Sub-Major':<12} | {'Level':<10}")
    print("-" * 105)
    
    for emp in results:
        print(f"{emp['id']:<16} | {emp['name']:<12} | {emp['location']:<10} | {emp['major']:<15} | {emp['sub_major']:<12} | {emp['level']:<10}")
    print("-" * 105 + "\n")

# ==========================================
# 4. التشغيل الرئيسي
# ==========================================
if __name__ == "__main__":
    employees_db = get_employees_list()

    print("=== Super Search Tool (Text & Numbers) ===")
    print("Examples you can try:")
    print(" 1. '1001'        -> Finds employee with ID containing 1001")
    print(" 2. 'Riyadh 050'  -> Finds employee in Riyadh with sequence 050")
    print(" 3. '2411'        -> Finds matches starting with 24 (Year 2024)...")
    print("Type 'exit' to stop.\n")

    while True:
        user_input = input("Enter Search (ID, Name, Loc, or Mix): ")
        
        if user_input.lower() == 'exit':
            print("Goodbye!")
            break
        
        if user_input.strip() == "":
            continue

        found_employees = search_employees(employees_db, user_input)
        display_results(found_employees)
        