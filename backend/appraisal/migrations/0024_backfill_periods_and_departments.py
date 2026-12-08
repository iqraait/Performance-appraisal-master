from django.db import migrations


def backfill_periods_and_departments(apps, schema_editor):
    Employee = apps.get_model('appraisal', 'Employee')
    IncentivePeriod = apps.get_model('appraisal', 'IncentivePeriod')
    Department = apps.get_model('appraisal', 'Department')
    DutyLocation = apps.get_model('appraisal', 'DutyLocation')

    periods = list(IncentivePeriod.objects.all())
    period_by_name = {}
    for p in periods:
        if p.name:
            period_by_name[p.name.strip().lower()] = p
        if p.months:
            period_by_name[p.months.strip().lower()] = p

    for emp in Employee.objects.all():
        if emp.incentive_period_id:
            emp.incentive_periods.add(emp.incentive_period_id)
        elif emp.assignment_period:
            matched = period_by_name.get(emp.assignment_period.strip().lower())
            if matched:
                emp.incentive_periods.add(matched.id)

    # Sync distinct departments from Employee and DutyLocation into Department master
    existing_depts = {d.strip().lower() for d in Department.objects.values_list('name', flat=True) if d}
    dept_candidates = set()
    for d in Employee.objects.exclude(department='').values_list('department', flat=True).distinct():
        if d:
            for sub in d.split(','):
                s = sub.strip()
                if s:
                    dept_candidates.add(s)
    for d in DutyLocation.objects.exclude(department='').values_list('department', flat=True).distinct():
        if d:
            for sub in d.split(','):
                s = sub.strip()
                if s:
                    dept_candidates.add(s)

    for dept_name in sorted(dept_candidates):
        if dept_name.lower() not in existing_depts:
            Department.objects.create(name=dept_name, is_active=True)
            existing_depts.add(dept_name.lower())


def noop_reverse(apps, schema_editor):
    pass


class Migration(migrations.Migration):

    dependencies = [
        ('appraisal', '0023_appraisal_approved_at_appraisal_approved_by_and_more'),
    ]

    operations = [
        migrations.RunPython(backfill_periods_and_departments, noop_reverse),
    ]
