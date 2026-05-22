import models
from sqlalchemy.orm import Session
from auth import hash_password

DEFAULT_USERS = [
    {"username": "admin", "password": "admin123", "role": "admin"},
    {"username": "user", "password": "user123", "role": "user"},
]


def seed_users(db: Session):
    changed = False
    for config in DEFAULT_USERS:
        user = db.query(models.User).filter(models.User.username == config["username"]).first()
        if not user:
            db.add(
                models.User(
                    username=config["username"],
                    password_hash=hash_password(config["password"]),
                    role=config["role"],
                )
            )
            changed = True
        elif user.role != config["role"]:
            user.role = config["role"]
            changed = True

    if changed:
        db.commit()

def seed_data(db: Session):
    seed_users(db)

    # Check if there's any data
    if db.query(models.Form).first():
        return
    
    # Create sample form with calculation rule
    sample_fields = [
        {
            "id": "item_price",
            "name": "item_price",
            "label": "商品单价 (元)",
            "type": "number",
            "required": True,
            "calc_rule": ""
        },
        {
            "id": "item_count",
            "name": "item_count",
            "label": "购买数量",
            "type": "number",
            "required": True,
            "calc_rule": ""
        },
        {
            "id": "discount",
            "name": "discount",
            "label": "折扣额",
            "type": "number",
            "required": False,
            "calc_rule": ""
        },
        {
            "id": "total_price",
            "name": "total_price",
            "label": "实付总价 (元)",
            "type": "calculation",
            "required": False,
            "calc_rule": "item_price * item_count - (discount || 0)"
        },
        {
            "id": "note",
            "name": "note",
            "label": "备注",
            "type": "text",
            "required": False,
            "calc_rule": ""
        },
        {
            "id": "order_date",
            "name": "order_date",
            "label": "订单日期",
            "type": "date",
            "required": True,
            "calc_rule": ""
        }
    ]
    
    form = models.Form(
        title="商品采购登记表 (演示)",
        description="这是一个包含自动计算字段的演示表单。实付总价 = 购买数量 * 商品单价 - 折扣额",
        fields=sample_fields
    )
    db.add(form)
    db.commit()
    db.refresh(form)
    
    # Create sample submissions
    sub1 = models.Submission(
        form_id=form.id,
        data={
            "item_price": 50,
            "item_count": 10,
            "discount": 20,
            "total_price": 480,
            "note": "加急",
            "order_date": "2026-02-26"
        }
    )
    db.add(sub1)

    sub2 = models.Submission(
        form_id=form.id,
        data={
            "item_price": 100,
            "item_count": 2,
            "discount": 0,
            "total_price": 200,
            "note": "普通",
            "order_date": "2026-02-26"
        }
    )
    db.add(sub2)
    db.commit()
    import logging
    logging.basicConfig(level=logging.INFO)
    logging.info("Database seeded successfully.")
