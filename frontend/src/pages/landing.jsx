import React from 'react'
import "../App.css"
import { Link, useNavigate } from 'react-router-dom'
export default function LandingPage() {


    const router = useNavigate();

    return (
        <div className='landingPageContainer'>
            <nav>
                <div className='navHeader'>
                    <h2>Interview Panel</h2>
                </div>
                <div className='navlist'>
                    <p onClick={() => {
                        router("/aljk23")
                    }}>Join as Guest</p>
                    <p onClick={() => {
                        router("/auth")

                    }}>Register</p>
                    <div onClick={() => {
                        router("/auth")

                    }} role='button'>
                        <p>Login</p>
                    </div>
                </div>
            </nav>


            <div className="landingMainContainer">
                {/* <div>
                    <h1><span style={{ color: "#FF9839" }}>Connect</span> here. Ones</h1>

                    <p>Cover a distance by Interview Panel</p>
                    <div role='button'>
                        <Link to={"/auth"}>Get Started</Link>
                    </div>
                </div> */}
                <div className="text-center p-6">
                <h1 className="text-4xl font-bold">
                    <span style={{ color: "#FF9839" }}>Candidate</span> & Interviewer
                </h1>

                <p>Cover a distance by Interview Panel</p>

                <div role='button'>
                        <Link to={"/auth"}>Get Started</Link>
                    </div>
                </div>

                <div>

                    <img src="/mobile.png" alt="" />

                </div>
            </div>



        </div>
    )
}
