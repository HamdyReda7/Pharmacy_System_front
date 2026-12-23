import Footer from '../../components/Footer/Footer'
import Navbar from '../../components/Navbar/Navbar'
import Category from './Category/Category'
import Header from './Header/Header'
import WhyOurPharmacy from './WhyOurPharmacy/WhyOurPharmacy'
import ServicesAtHand from './ServicesAtHand/ServicesAtHand'

function AllHome() {
    return (
        <div>
            <Navbar />
            <Header />
            <Category />
            <WhyOurPharmacy />
            <ServicesAtHand />
            <Footer/>
        </div>
    )
}

export default AllHome
