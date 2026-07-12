import Footer from '../../components/Footer/Footer'
import Navbar from '../../components/Navbar/Navbar'
import Category from './Category/Category'
import Header from './Header/Header'
import Subscription from './subscription/Subscription'
import Why from './why/Why'

function AllHome() {
    return (
        <div>
            <Navbar />
            <Header />
            <Category />
            <Why />
            <Subscription/>
            <Footer/>
        </div>
    )
}

export default AllHome
