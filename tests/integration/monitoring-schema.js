// Group name schema test. The API rejects CR, LF, U+2028, and U+2029. The
// schema pattern must reject the same names and accept a name with a space.
load("/opt/price-crawler/mongodb/bootstrap.js");
const database = authenticatedDatabase();
database.interest_groups.deleteMany({});

function group(name) {
  return {
    _id: ObjectId(),
    owner_id: ObjectId(),
    name: name,
    created_at: new Date(),
    updated_at: new Date(),
  };
}

database.interest_groups.insertOne(group("my group"));
// An inner Unicode space is allowed, because strings.TrimSpace trims only ends.
database.interest_groups.insertOne(group("group\u00A0name"));

const invalidNames = [
  "a\rb", "a\nb", "a\u2028b", "a\u2029b",
  " leading", "trailing ",
  "trailing\n", "\nleading", "trailing\r",
  " leading\u00A0", "trailing\u00A0",
  " leading\u2003", "trailing\u3000",
  " trailing\u2028", "trailing\u2029",
  "\u0085leading", "trailing\u205F",
];
for (const name of invalidNames) {
  try {
    database.interest_groups.insertOne(group(name));
    print("schema accepted an invalid group name");
    quit(1);
  } catch (err) {
    if (!/validation/i.test(String(err))) {
      print("unexpected insert error: " + err);
      quit(2);
    }
  }
}

database.interest_groups.deleteMany({});
print("monitoring schema passed");
