import { useState } from "react";


// ================= SAMPLE COLLECTION CENTRES =================

// Temporary data for frontend testing.
// Will be replaced with real DynamoDB data during integration.

export const centres = [

    {
        id: "campus",
        name: "MNNIT",
        address: "MNNIT Campus, Prayagraj",
        hours: "9 AM – 6 PM",
        start: 9,
        end: 18
    },

    {
        id: "civil",
        name: "Civil Lines",
        address: "Civil Lines, Prayagraj",
        hours: "10 AM – 7 PM",
        start: 10,
        end: 19
    },

    {
        id: "katra",
        name: "Katra Collection Centre",
        address: "Katra, Prayagraj",
        hours: "9 AM – 5 PM",
        start: 9,
        end: 17
    },

    {
        id: "naini",
        name: "Naini Collection Centre",
        address: "Naini, Prayagraj",
        hours: "10 AM – 6 PM",
        start: 10,
        end: 18
    }
];


// ================= CUSTOM DONATION HOOK =================

const useDonations = () => {


    // ================= CURRENT PAGE =================

    const [page, go] = useState("Dashboard");


    // ================= DONATION RECORDS =================

    const [rows, setRows] = useState([]);


    // ================= SELECTED DONATION MODE =================

    const [choice, setChoice] = useState(null);


    // ================= CHOOSE DONATION MODE =================

    const choose = (
        mode,
        centreId = centres[0].id
    ) => {

        setChoice({

            mode,

            centreId
        });

        go("Schedule");
    };


    // ================= ADD DONATION =================

    const add = (data) => {

        const row = {

            ...data,

            id: crypto.randomUUID(),

            created: new Date().toLocaleString("en-IN"),

            status: "Scheduled"
        };


        // Add latest donation at the beginning

        setRows((previous) => [

            row,

            ...previous
        ]);


        // Redirect after successful donation

        go("My Donations");
    };


    // ================= CANCEL DONATION =================

    const cancel = (id) => {

        setRows((previous) =>

            previous.map((row) => {

                if (
                    row.id === id &&
                    row.status === "Scheduled"
                ) {

                    return {

                        ...row,

                        status: "Cancelled",

                        cancelledAt:
                            new Date().toLocaleString("en-IN")
                    };
                }

                return row;
            })
        );


        go("Donation History");
    };


    // ================= RETURN HOOK VALUES =================

    return {

        rows,

        page,

        go,

        add,

        cancel,

        choice,

        choose
    };
};

export default useDonations;