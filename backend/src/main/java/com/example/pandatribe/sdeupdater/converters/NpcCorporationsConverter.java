package com.example.pandatribe.sdeupdater.converters;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.stereotype.Component;

import java.io.BufferedWriter;
import java.io.IOException;
import java.util.List;

/**
 * Converts npcCorporations.jsonl to SQL for the npcCorporations table: which faction each NPC corporation
 * belongs to (the LP store groups its corporation list by it). ESI only reports factions for militias.
 */
@Component
public class NpcCorporationsConverter extends SdeJsonToSqlConverter {

    @Override
    public List<String> tables() {
        return List.of("npcCorporations");
    }

    @Override
    protected void writeDropStatement(BufferedWriter writer) throws IOException {
        writer.write("DROP TABLE IF EXISTS npcCorporations_new;\n\n");
    }

    @Override
    protected void writeCreateStatement(BufferedWriter writer) throws IOException {
        writer.write("CREATE TABLE npcCorporations_new (\n");
        writer.write("  corporationID INT NOT NULL,\n");
        writer.write("  corporationName VARCHAR(255),\n");
        writer.write("  factionID INT,\n");
        writer.write("  PRIMARY KEY (corporationID)\n");
        writer.write(") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n");
    }

    @Override
    protected void writeInsertStatements(BufferedWriter writer, List<JsonNode> records) throws IOException {
        StringBuilder insert = new StringBuilder("INSERT INTO npcCorporations_new (corporationID, corporationName, factionID) VALUES\n");
        for (int i = 0; i < records.size(); i++) {
            JsonNode corporation = records.get(i);
            if (i > 0) {
                insert.append(",\n");
            }
            JsonNode name = corporation.get("name");
            insert.append("(")
                    .append(corporation.get("_key").asInt()).append(", ")
                    .append(name != null && name.has("en") ? escapeSql(name.get("en").asText()) : sqlNull()).append(", ")
                    .append(getInt(corporation, "factionID"))
                    .append(")");
        }
        insert.append(";\n\n");
        writer.write(insert.toString());
    }

    @Override
    protected void writeIndexStatements(BufferedWriter writer) {
        // 283 rows, read whole: no index needed
    }
}
