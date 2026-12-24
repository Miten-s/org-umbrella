import Group from "../models/group.model";
import Location from "../models/location.model";
import Sample from "../models/sample.model";
import { groupWhere, hasGroupLink, normalizeIdentifiers } from "./crud-factory";

const scope = {
  accessGroupIds: ["0b2c7a52-4d0e-4f0c-9b51-1f1f4a1f0a11"],
  homeGroupId: null,
  operateAll: false,
  resolved: true
};

describe("group scope", () => {
  it("knows a link to a lab group from Lab Group's own written ID", () => {
    expect(hasGroupLink(Sample)).toBe(true);
    expect(hasGroupLink(Group)).toBe(false);
  });

  it("filters samples by group but never hides the lab groups themselves", () => {
    expect(
      Object.getOwnPropertySymbols(groupWhere(Sample, scope))
    ).toHaveLength(1);
    expect(Object.getOwnPropertySymbols(groupWhere(Group, scope))).toHaveLength(
      0
    );
  });
});

describe("normalizeIdentifiers", () => {
  const config = {
    model: Location,
    entityName: "Location",
    permissionEntity: "LOCATION",
    uniqueField: "locationId",
    searchFields: []
  } as any;

  it("stores IDs in capital letters and leaves other text alone", () => {
    expect(
      normalizeIdentifiers(config, {
        locationId: " lims_test123 ",
        locationName: "Cold room"
      })
    ).toEqual({ locationId: "LIMS_TEST123", locationName: "Cold room" });
  });

  it("keeps a linked record's uuid and an older ID that did not change", () => {
    const uuid = "0b2c7a52-4d0e-4f0c-9b51-1f1f4a1f0a11";
    expect(normalizeIdentifiers(config, { locationId: uuid }).locationId).toBe(
      uuid
    );
    const existing = { get: () => "old-id" } as any;
    expect(
      normalizeIdentifiers(config, { locationId: "old-id" }, existing)
        .locationId
    ).toBe("old-id");
    expect(
      normalizeIdentifiers(config, { locationId: "new-id" }, existing)
        .locationId
    ).toBe("NEW-ID");
  });
});
