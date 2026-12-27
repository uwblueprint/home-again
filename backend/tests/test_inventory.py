"""Tests for the inventory item types the donate and referral forms offer."""

import pytest_asyncio
from sqlalchemy import delete, update

from app.models import Inventory, ReferralItem

FURNITURE_BASE = {
    "name": "Sofa",
    "image_url": "https://example.com/sofa.jpg",
    "description": "No stains",
    "colour": "brown",
    "category": "Seating",
    "smoking_household": False,
    "has_pets": False,
    "status": "PICKUP_PENDING",
}


@pytest_asyncio.fixture
async def inventory(db_session):
    # The test database lives for the whole session; start from a known set.
    await db_session.execute(delete(Inventory))
    # Units earlier tests approved would still count as held.
    await db_session.execute(update(ReferralItem).values(inventory_id=None))
    rows = [
        Inventory(
            id="mattress-only-queen",
            name="Mattress Only",
            size="Queen",
            category="Bed",
            quantity=2,
            position=1,
        ),
        Inventory(
            id="sofa-couch",
            name="Sofa/Couch",
            category="Seating",
            quantity=0,
            position=0,
        ),
    ]
    db_session.add_all(rows)
    await db_session.commit()
    return rows


async def test_lists_item_types_in_form_order(client, inventory):
    resp = await client.get("/api/inventory")
    assert resp.status_code == 200, resp.text
    data = resp.json()
    assert [item["id"] for item in data] == ["sofa-couch", "mattress-only-queen"]
    assert data[1]["size"] == "Queen"
    assert data[1]["quantity"] == 2


async def test_inventory_needs_a_login(unauthenticated_client, inventory):
    """Stock counts are internal, so reading inventory needs a login."""
    client, _app = unauthenticated_client
    assert (await client.get("/api/inventory")).status_code == 401
    assert (await client.get("/api/inventory/sofa-couch")).status_code == 401
    assert (
        await client.get("/api/inventory/holds", params={"inventory_ids": "sofa-couch"})
    ).status_code == 401


async def test_gets_one_item_type(client, inventory):
    resp = await client.get("/api/inventory/sofa-couch")
    assert resp.status_code == 200, resp.text
    assert resp.json()["name"] == "Sofa/Couch"


async def test_unknown_item_type_is_404(client, inventory):
    resp = await client.get("/api/inventory/nope")
    assert resp.status_code == 404


async def test_furniture_records_its_inventory_type(client, inventory):
    resp = await client.post(
        "/api/furniture", json={**FURNITURE_BASE, "inventory_id": "sofa-couch"}
    )
    assert resp.status_code == 201, resp.text
    assert resp.json()["inventory_id"] == "sofa-couch"

    resp = await client.put(
        f"/api/furniture/{resp.json()['id']}", json={"inventory_id": None}
    )
    assert resp.status_code == 200, resp.text
    assert resp.json()["inventory_id"] is None


async def test_referral_items_record_the_type_asked_for(client, inventory):
    agency_free_client = await client.post(
        "/api/clients",
        json={
            "first_name": "Ivy",
            "last_name": "Inventory",
            "birthday": "1990-01-01",
            "family_type": "single",
            "num_children": 0,
            "num_adults": 1,
        },
    )
    assert agency_free_client.status_code == 201, agency_free_client.text
    resp = await client.post(
        "/api/referrals",
        json={
            "client_id": agency_free_client.json()["id"],
            "address_line_1": "1 Test St",
            "city": "St. John's",
            "status": "pending",
            "requested_items": [
                # From the referral form, which sends inventory_id.
                {"item": "Sofa/Couch", "quantity": 1, "inventory_id": "sofa-couch"},
                # Matched by name and size.
                {"item": "Mattress Only", "size": "Queen", "quantity": 1},
                # An id that doesn't exist falls back to the name, which
                # doesn't match either.
                {"item": "Rocking horse", "inventory_id": "nope"},
            ],
        },
    )
    assert resp.status_code == 201, resp.text
    assert [item["inventory_id"] for item in resp.json()["items"]] == [
        "sofa-couch",
        "mattress-only-queen",
        None,
    ]


# ── Quantity rules ────────────────────────────────────────────────────────────


async def counts_of(client, inventory_id):
    """(quantity, held, available) for one type."""
    resp = await client.get(f"/api/inventory/{inventory_id}")
    assert resp.status_code == 200, resp.text
    data = resp.json()
    return data["quantity"], data["held"], data["available"]


async def quantity_of(client, inventory_id):
    return (await counts_of(client, inventory_id))[0]


async def approve(client, referral, item):
    return await client.post(
        f"/api/referrals/{referral['id']}/items/{item['id']}/approve"
    )


async def approved_sofa_request(client, approve_it=True):
    person = await client.post(
        "/api/clients",
        json={
            "first_name": "Quinn",
            "last_name": "Quantity",
            "birthday": "1990-01-01",
            "family_type": "single",
            "num_children": 0,
            "num_adults": 1,
        },
    )
    referral = (
        await client.post(
            "/api/referrals",
            json={
                "client_id": person.json()["id"],
                "address_line_1": "1 Test St",
                "city": "St. John's",
                "status": "pending",
                "requested_items": [
                    {"item": "Sofa/Couch", "quantity": 1, "inventory_id": "sofa-couch"}
                ],
            },
        )
    ).json()
    item = referral["items"][0]
    if approve_it:
        assert (await approve(client, referral, item)).status_code == 200
    route = (
        await client.post("/api/routes", json={"date": "2026-06-15T09:00:00"})
    ).json()
    return referral, item, route


async def set_quantity(db_session, inventory_id, quantity):
    await db_session.execute(
        update(Inventory).where(Inventory.id == inventory_id).values(quantity=quantity)
    )
    await db_session.commit()


async def schedule(client, item, route):
    return await client.post(
        "/api/dropoffs", json={"route_id": route["id"], "referral_item_id": item["id"]}
    )


async def referral_with_inventory_request(
    client, inventory_id, name, quantity=1, size=None
):
    person = await client.post(
        "/api/clients",
        json={
            "first_name": "Hold",
            "last_name": "Test",
            "birthday": "1990-01-01",
            "family_type": "single",
            "num_children": 0,
            "num_adults": 1,
        },
    )
    item = {"item": name, "inventory_id": inventory_id, "quantity": quantity}
    if size is not None:
        item["size"] = size
    response = await client.post(
        "/api/referrals",
        json={
            "client_id": person.json()["id"],
            "address_line_1": "1 Test St",
            "city": "St. John's",
            "status": "pending",
            "requested_items": [item],
        },
    )
    assert response.status_code == 201, response.text
    return response.json()


async def approve_all_items(client, referral):
    for item in referral["items"]:
        response = await approve(client, referral, item)
        assert response.status_code == 200, response.text


async def test_holds_returns_zeroes_for_inventory_ids_without_holds(client, inventory):
    response = await client.get(
        "/api/inventory/holds",
        params=[
            ("inventory_ids", "sofa-couch"),
            ("inventory_ids", "mattress-only-queen"),
        ],
    )
    assert response.status_code == 200, response.text
    assert response.json() == {
        "sofa-couch": {"held": 0, "holds": []},
        "mattress-only-queen": {"held": 0, "holds": []},
    }


async def test_holds_include_only_approved_and_scheduled_units(
    client, db_session, inventory
):
    await set_quantity(db_session, "sofa-couch", 10)
    _, _, _ = await approved_sofa_request(client)

    _, scheduled_item, route = await approved_sofa_request(client)
    scheduled = await schedule(client, scheduled_item, route)
    assert scheduled.status_code == 201, scheduled.text

    _, _, _ = await approved_sofa_request(client, approve_it=False)

    _, rejected_item, _ = await approved_sofa_request(client, approve_it=False)
    rejected = await client.post(
        f"/api/referrals/{rejected_item['referral_id']}/items/{rejected_item['id']}/reject",
        json={},
    )
    assert rejected.status_code == 200, rejected.text

    _, delivered_item, route = await approved_sofa_request(client)
    dropoff = await schedule(client, delivered_item, route)
    assert dropoff.status_code == 201, dropoff.text
    delivered = await client.post(f"/api/dropoffs/{dropoff.json()['id']}/deliver")
    assert delivered.status_code == 200, delivered.text

    response = await client.get(
        "/api/inventory/holds", params={"inventory_ids": "sofa-couch"}
    )
    assert response.status_code == 200, response.text
    assert response.json()["sofa-couch"]["held"] == 2
    assert len(response.json()["sofa-couch"]["holds"]) == 2


async def test_holds_groups_multiple_units_from_one_referral(
    client, db_session, inventory
):
    await set_quantity(db_session, "sofa-couch", 3)
    referral = await referral_with_inventory_request(
        client, "sofa-couch", "Sofa/Couch", quantity=3
    )
    await approve_all_items(client, referral)

    response = await client.get(
        "/api/inventory/holds", params={"inventory_ids": "sofa-couch"}
    )
    assert response.status_code == 200, response.text
    assert response.json()["sofa-couch"] == {
        "held": 3,
        "holds": [{"referral_id": referral["id"], "units": 3}],
    }


async def test_holds_can_exclude_one_referral(client, db_session, inventory):
    await set_quantity(db_session, "sofa-couch", 2)
    first, first_item, _ = await approved_sofa_request(client)
    second, second_item, _ = await approved_sofa_request(client)

    response = await client.get(
        "/api/inventory/holds",
        params={
            "inventory_ids": "sofa-couch",
            "exclude_referral_id": first["id"],
        },
    )
    assert response.status_code == 200, response.text
    assert response.json()["sofa-couch"] == {
        "held": 1,
        "holds": [{"referral_id": second["id"], "units": 1}],
    }


async def test_holds_returns_multiple_inventory_types_in_one_request(
    client, db_session, inventory
):
    await set_quantity(db_session, "sofa-couch", 1)
    sofa, sofa_item, _ = await approved_sofa_request(client)
    mattress = await referral_with_inventory_request(
        client, "mattress-only-queen", "Mattress Only", size="Queen"
    )
    await approve_all_items(client, mattress)

    response = await client.get(
        "/api/inventory/holds",
        params=[
            ("inventory_ids", "sofa-couch"),
            ("inventory_ids", "mattress-only-queen"),
        ],
    )
    assert response.status_code == 200, response.text
    assert response.json() == {
        "sofa-couch": {
            "held": 1,
            "holds": [{"referral_id": sofa["id"], "units": 1}],
        },
        "mattress-only-queen": {
            "held": 1,
            "holds": [{"referral_id": mattress["id"], "units": 1}],
        },
    }


async def test_holds_match_inventory_held_count(client, db_session, inventory):
    await set_quantity(db_session, "sofa-couch", 2)
    await approved_sofa_request(client)
    await approved_sofa_request(client)

    response = await client.get(
        "/api/inventory/holds", params={"inventory_ids": "sofa-couch"}
    )
    assert response.status_code == 200, response.text
    assert (
        response.json()["sofa-couch"]["held"]
        == (await counts_of(client, "sofa-couch"))[1]
    )


async def test_holds_requires_at_least_one_inventory_id(client, inventory):
    assert (await client.get("/api/inventory/holds")).status_code == 422
    assert (
        await client.get("/api/inventory/holds", params={"inventory_ids": ""})
    ).status_code == 422


async def test_approving_holds_a_unit(client, db_session, inventory):
    await set_quantity(db_session, "sofa-couch", 2)
    await approved_sofa_request(client)
    assert await counts_of(client, "sofa-couch") == (2, 1, 1)


async def test_with_none_available_approving_is_refused(client, db_session, inventory):
    await set_quantity(db_session, "sofa-couch", 1)
    await approved_sofa_request(client)  # holds the only sofa

    referral, item, _ = await approved_sofa_request(client, approve_it=False)
    resp = await approve(client, referral, item)
    assert resp.status_code == 409, resp.text
    data = (await client.get(f"/api/referrals/{referral['id']}")).json()
    assert data["items"][0]["status"] == "PENDING_REVIEW"
    assert await counts_of(client, "sofa-couch") == (1, 1, 0)

    # Once another comes in, it can be approved.
    await set_quantity(db_session, "sofa-couch", 2)
    assert (await approve(client, referral, item)).status_code == 200
    assert await counts_of(client, "sofa-couch") == (2, 2, 0)


async def test_approving_twice_doesnt_hold_twice(client, db_session, inventory):
    await set_quantity(db_session, "sofa-couch", 1)
    referral, item, _ = await approved_sofa_request(client)
    assert (await approve(client, referral, item)).status_code == 200
    assert await counts_of(client, "sofa-couch") == (1, 1, 0)


async def test_rejecting_an_approved_unit_releases_it(client, db_session, inventory):
    await set_quantity(db_session, "sofa-couch", 1)
    referral, item, _ = await approved_sofa_request(client)
    resp = await client.post(
        f"/api/referrals/{referral['id']}/items/{item['id']}/reject", json={}
    )
    assert resp.status_code == 200, resp.text
    assert await counts_of(client, "sofa-couch") == (1, 0, 1)


async def test_scheduling_doesnt_change_the_count(client, db_session, inventory):
    await set_quantity(db_session, "sofa-couch", 1)
    _, item, route = await approved_sofa_request(client)
    assert (await schedule(client, item, route)).status_code == 201
    assert await counts_of(client, "sofa-couch") == (1, 1, 0)


async def test_cancelling_a_dropoff_keeps_the_unit_held(client, db_session, inventory):
    await set_quantity(db_session, "sofa-couch", 1)
    _, item, route = await approved_sofa_request(client)
    dropoff = (await schedule(client, item, route)).json()

    assert (await client.delete(f"/api/dropoffs/{dropoff['id']}")).status_code == 204
    # Back to approved, so still held for this client.
    assert await counts_of(client, "sofa-couch") == (1, 1, 0)


async def test_delivering_takes_one_off_the_count(client, db_session, inventory):
    await set_quantity(db_session, "sofa-couch", 1)
    _, item, route = await approved_sofa_request(client)
    dropoff = (await schedule(client, item, route)).json()

    resp = await client.post(f"/api/dropoffs/{dropoff['id']}/deliver")
    assert resp.status_code == 200, resp.text
    assert await counts_of(client, "sofa-couch") == (0, 0, 0)


async def test_delivering_with_none_on_hand_is_refused(client, db_session, inventory):
    await set_quantity(db_session, "sofa-couch", 1)
    _, item, route = await approved_sofa_request(client)
    dropoff = (await schedule(client, item, route)).json()
    # Someone corrected the count down after it was approved.
    await set_quantity(db_session, "sofa-couch", 0)

    resp = await client.post(f"/api/dropoffs/{dropoff['id']}/deliver")
    assert resp.status_code == 409, resp.text
    assert await counts_of(client, "sofa-couch") == (0, 1, -1)


async def test_a_picked_up_donation_adds_its_approved_items(
    client, db_session, inventory
):
    await set_quantity(db_session, "sofa-couch", 0)
    donor = (
        await client.post(
            "/api/donors",
            json={
                "first_name": "Dana",
                "last_name": "Donor",
                "email": "dana@inventory.test",
                "phone": "555-0100",
            },
        )
    ).json()
    donation = (
        await client.post("/api/donations", json={"donor_id": donor["id"]})
    ).json()
    items = []
    for _ in range(3):
        resp = await client.post(
            "/api/furniture",
            json={
                **FURNITURE_BASE,
                "donation_id": donation["id"],
                "inventory_id": "sofa-couch",
            },
        )
        items.append(resp.json())
    await client.post(f"/api/furniture/{items[0]['id']}/approve")
    await client.post(f"/api/furniture/{items[1]['id']}/approve")
    await client.post(
        f"/api/furniture/{items[2]['id']}/reject",
        json={"rejection_reason": "condition"},
    )

    resp = await client.put(
        f"/api/donations/{donation['id']}", json={"status": "completed"}
    )
    assert resp.status_code == 200, resp.text
    # Two approved sofas collected; the rejected one wasn't.
    assert await quantity_of(client, "sofa-couch") == 2

    # Saving it as completed again doesn't count them twice.
    await client.put(f"/api/donations/{donation['id']}", json={"status": "completed"})
    assert await quantity_of(client, "sofa-couch") == 2

    # Picked up is final: moving it back would let it be counted again.
    resp = await client.put(
        f"/api/donations/{donation['id']}", json={"status": "pending"}
    )
    assert resp.status_code == 400
    assert await quantity_of(client, "sofa-couch") == 2


async def test_declining_a_referral_releases_its_units(client, db_session, inventory):
    await set_quantity(db_session, "sofa-couch", 1)
    referral, item, route = await approved_sofa_request(client)
    await schedule(client, item, route)
    assert await counts_of(client, "sofa-couch") == (1, 1, 0)

    resp = await client.put(
        f"/api/referrals/{referral['id']}", json={"status": "declined"}
    )
    assert resp.status_code == 200, resp.text
    assert await counts_of(client, "sofa-couch") == (1, 0, 1)


async def test_deleting_a_referral_releases_its_units(client, db_session, inventory):
    await set_quantity(db_session, "sofa-couch", 1)
    referral, item, route = await approved_sofa_request(client)
    await schedule(client, item, route)

    assert (await client.delete(f"/api/referrals/{referral['id']}")).status_code == 204
    assert await counts_of(client, "sofa-couch") == (1, 0, 1)


async def test_donate_form_bed_frames_resolve_by_size(db_session, inventory):
    from app.services import inventory_service

    db_session.add(
        Inventory(
            id="metal-bed-frame-tw-db",
            name="Metal Bed Frame",
            size="TW/DB",
            category="Bed",
        )
    )
    await db_session.commit()

    match = await inventory_service.resolve_inventory_item(
        db_session, "Bed frames", "TW/DB"
    )
    assert match is not None and match.id == "metal-bed-frame-tw-db"
    # Without a size there's no way to tell which row it is.
    assert (
        await inventory_service.resolve_inventory_item(db_session, "Bed frames") is None
    )


async def test_staff_can_set_the_count(client, db_session, inventory):
    await set_quantity(db_session, "sofa-couch", 0)
    await approved_sofa_request(client, approve_it=False)

    resp = await client.patch("/api/inventory/sofa-couch", json={"quantity": 3})
    assert resp.status_code == 200, resp.text
    assert (resp.json()["quantity"], resp.json()["available"]) == (3, 3)
    assert await counts_of(client, "sofa-couch") == (3, 0, 3)


async def test_setting_the_count_below_held_shows_the_shortfall(
    client, db_session, inventory
):
    await set_quantity(db_session, "sofa-couch", 2)
    await approved_sofa_request(client)
    await approved_sofa_request(client)

    resp = await client.patch("/api/inventory/sofa-couch", json={"quantity": 1})
    assert resp.status_code == 200, resp.text
    assert await counts_of(client, "sofa-couch") == (1, 2, -1)


async def test_the_count_cant_be_negative_or_set_on_an_unknown_type(client, inventory):
    resp = await client.patch("/api/inventory/sofa-couch", json={"quantity": -1})
    assert resp.status_code == 422
    resp = await client.patch("/api/inventory/nope", json={"quantity": 1})
    assert resp.status_code == 404


async def test_setting_the_count_needs_a_login(unauthenticated_client, inventory):
    client, _app = unauthenticated_client
    resp = await client.patch("/api/inventory/sofa-couch", json={"quantity": 5})
    assert resp.status_code == 401
